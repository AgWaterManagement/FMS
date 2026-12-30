import { useState, useRef, useEffect } from "react";
import { Row, Col, Button, Form, Input, DatePicker, Divider, Tooltip, Typography, Space, Collapse, message, Select } from "antd";
import { MapContainer, TileLayer, Circle, Polygon, Rectangle, Popup, Tooltip as LeafletTooltip, useMapEvents, LayersControl, useMap } from "react-leaflet";
import { ScaleControl } from 'react-leaflet/ScaleControl'

import "leaflet/dist/leaflet.css";
import L from "leaflet";

import { OpenStreetMapProvider, GeoSearchControl } from 'leaflet-geosearch';
import 'leaflet-geosearch/dist/geosearch.css';

import dayjs from "dayjs";
//import dayOfYear from 'dayjs/plugin/dayOfYear' // ES 2015

import { secrets } from "../../secrets";

import { QuestionCircleTwoTone, DeleteTwoTone, CheckCircleTwoTone } from '@ant-design/icons';

import stationData from "../usbr_map.json";
import IrrigationTable from "./IrrigationTable";
import SoilLayers from "./SoilLayers";
import CropCoefficientsChart from "./CropCoefficientsChart";
import PropertySheet from "../common/PropertySheet";
import MoreInfo from "../common/MoreInfo";
import { getCentroid } from "../../helpers";

//import SoilsImage from "./soils.jpg";

const { Text, Paragraph, Title } = Typography;
const { Option } = Select;
const { BaseLayer } = LayersControl;

const ZOOM_LEVEL_FOR_FIELDS = 10; // Zoom level threshold to fetch and display available fields
const MY_FIELDS_COLOR = "#0000FF"; // Blue for user fields
const AVAIL_FIELDS_COLOR = "#030303"; // Red for available fields
const SELECTED_FIELD_COLOR = "#FF0000"; // Green for highlighted user field

const OregonBounds = [
    [41.991794, -124.566244], // Southwest corner of Oregon
    [46.292035, -116.463262]  // Northeast corner of Oregon
];

const BuildFormItems = (formItems) => {
    const items = [];
    try {
        formItems.forEach((section, index) => {
            let _item = null;

            items.push(<Divider key={`divider-${index}`} orientation="left">{section.section}</Divider>);

            // Loop through each field in the section and create the appropriate form item based on its type
            section.fields.forEach((item, itemIndex) => {
                _item = null;

                if (item.type === 'Input') {
                    _item = (
                        <Col key={`col-${index}-${itemIndex}`} style={{ display: 'inline-block', width: '33%' }}>
                            <Form.Item key={`fi-${index}-${itemIndex}`} label={item.label} name={item.name}>
                                <Input type={item.inputType} style={{ minWidth: '6em', maxWidth: '9em' }} addonAfter={item.addonAfter} />
                            </Form.Item>
                        </Col>
                    );
                } else if (item.type === 'DatePicker') {
                    _item = (
                        <Col key={`col-${index}-${itemIndex}`} style={{ display: 'inline-block', width: '33%' }}>
                            <Form.Item key={`fi-${index}-${itemIndex}`} label={item.label} name={item.name}>
                                <DatePicker style={{ width: "100%" }} />
                            </Form.Item>
                        </Col>
                    );
                }
                if (_item) {
                    items.push(_item);
                }
            });
        });
    } catch (err) {
        console.error("Error building form items:", err);
    }
    return items;
};



// Legend component for Leaflet map
const MapLegend = () => {
    // Use useMap to attach the legend to the map container
    const map = useMap();

    // Create a custom control for the legend
    // This effect runs once to add the legend div to the map
    // and cleans up on unmount
    // The legend is styled to match the field colors
    // (red for available, blue for user fields)
    // You can adjust the style as needed
    useEffect(() => {
        const legend = L.control({ position: "bottomright" });

        legend.onAdd = function () {
            const div = L.DomUtil.create("div", "leaflet-control leaflet-bar leaflet-legend-control");
            div.style.color = 'black';
            div.style.background = "rgba(255,255,255,0.95)";
            div.style.padding = "10px 16px";
            div.style.borderRadius = "6px";
            div.style.boxShadow = "0 1px 5px rgba(0,0,0,0.4)";
            div.innerHTML = `
                <div style="font-weight:bold; margin-bottom: 6px;">Legend</div>
                <div style="display:flex;align-items:center;margin-bottom:4px">
                    <span style="display:inline-block;width:18px;height:12px;background:transparent;border-style:solid;border-color:${MY_FIELDS_COLOR};opacity:1;borderWidth:5px;margin-right:8px;"></span>
                    <span>My Fields</span>
                </div>
                <div style="display:flex;align-items:center;;margin-bottom:4px">
                    <span style="display:inline-block;width:18px;height:12px;background:transparent;border-style:solid;border-color:${SELECTED_FIELD_COLOR};opacity:1;borderWidth:5px;margin-right:8px;"></span>
                    <span>Selected Field</span>
                </div>
                <div style="display:flex;align-items:center;margin-bottom:4px;">
                    <span style="display:inline-block;width:18px;height:12px;background:transparent;border-style:solid;border-color:${AVAIL_FIELDS_COLOR};opacity:1;borderWidth:3px;margin-right:8px;"></span>
                    <span>Other Ag Fields</span>
                </div>
            `;
            return div;
        };

        legend.addTo(map);

        // Cleanup on unmount
        return () => {
            legend.remove();
        };
    }, [map]);

    return null;
};

const SearchLocation = (props) => {
    // Get access to leaflet map
    const { provider } = props;

    // Get search control
    const searchControl = new GeoSearchControl({
        provider: provider,
    });

    //   Access Leaflet Map
    const map = useMap(props);
    useEffect(() => {
        // Add searchControl to Leaflet map
        map.addControl(searchControl);
        return () => map.removeControl(searchControl);
    });

    return null; // Do not render any thing
}

// FieldLocator Map Control
const FieldLocator = ({ userFields, addUserField, currentField, setCurrentField, zoomBounds = OregonBounds, setZoomBounds }) => {

    const [map, setMap] = useState(null);
    const [showMap, setShowMap] = useState(true);
    const [availFields, setAvailFields] = useState([]);
    const userLocation = useRef(null);

    useEffect(() => {
        if (map) {
            map.fitBounds(zoomBounds, { padding: [20, 20] });
        }
    }, [zoomBounds, map]);

    const FIELD_BOUNDARIES_URL = "https://services1.arcgis.com/CD5mKowwN6nIaqd8/arcgis/rest/services/Oregon_Hyd_Area_Ag_Boundaries_20241016_view/FeatureServer";

    /**
     * Fetches geodata from the FieldBoundariesURL based on a bounding rectangle.
     * @param {number} minLat - Minimum latitude (south)
     * @param {number} minLng - Minimum longitude (west)
     * @param {number} maxLat - Maximum latitude (north)
     * @param {number} maxLng - Maximum longitude (east)
     * @returns {Promise<Object>} - The GeoJSON or feature data from the ArcGIS REST API
     */
    async function fetchAvailFields(minLat, minLng, maxLat, maxLng) {
        // ArcGIS REST API expects geometry as xmin, ymin, xmax, ymax (in spatial reference, usually WGS84)
        // See: https://developers.arcgis.com/rest/services-reference/enterprise/query-feature-service-layer-.htm
        const layer = 0; // Usually 0 for the first layer
        const geometry = `${minLng},${minLat},${maxLng},${maxLat}`;
        const url = `${FIELD_BOUNDARIES_URL}/${layer}/query` +
            `?geometry=${geometry}` +
            `&geometryType=esriGeometryEnvelope` +
            `&inSR=4326` + // WGS 84
            `&spatialRel=esriSpatialRelIntersects` +
            `&outFields=*` +
            `&returnGeometry=true` +
            `&f=geojson`;

        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to fetch field boundaries: ${response.status}`);
            }
            const result = await response.json();

            if (map && result.features) {
                // add a is_user_field property to each available field feature to indicate if it is already 
                // in the user's fields (these won't be displayed)
                result.features.forEach((feature) => {
                    if (userFields.some((userField) => userField.openET_id === feature.properties.OPENET_ID)) {
                        feature.properties.is_user_field = true;
                    } else {
                        feature.properties.is_user_field = false;
                    }
                });

                setAvailFields(result.features);
            } else {
                console.log("Invalid response from server: ", result);
                message.error("Field request failed. Invalid response from server.");
            }
        } catch (err) {
            console.error("Error fetching field boundaries:", err);
            return null;
        }
    }

    const handleGetLocation = () => {
        if (!navigator.geolocation) {
            message.error("Geolocation is not supported by your browser.");
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                userLocation.current = { lat: latitude, lng: longitude };
                console.log("User location:", latitude, longitude);
                map.setView([latitude, longitude], 14);

                const bounds = map.getBounds();
                fetchAvailFields(bounds.getSouth(), bounds.getWest(), bounds.getNorth(), bounds.getEast());
            },
            (error) => {
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        message.error("Permission denied. Please allow location access.");
                        break;
                    case error.POSITION_UNAVAILABLE:
                        message.error("Location information is unavailable.");
                        break;
                    case error.TIMEOUT:
                        message.error("Location request timed out.");
                        break;
                    default:
                        message.error("An unknown error occurred while fetching location.");
                        break;
                }
            }
        );
    };

    const handleToggleMap = () => {
        setShowMap(!showMap);
    };


    const MapEventHandler = () => {
        useMapEvents({
            zoomend() {
                const zoom = this.getZoom();
                if (zoom > ZOOM_LEVEL_FOR_FIELDS) {
                    // Get the current bounds of the map
                    const _this = this;  // this.bounds 
                    const _bounds = map.getBounds();
                    //setZoomBounds(_bounds);
                    fetchAvailFields(_bounds.getSouth(), _bounds.getWest(), _bounds.getNorth(), _bounds.getEast());
                }
            },
            moveend() {
                const zoom = this.getZoom();
                if (zoom > ZOOM_LEVEL_FOR_FIELDS) {
                    const _bounds = map.getBounds();
                    //setZoomBounds(_bounds);
                    fetchAvailFields(_bounds.getSouth(), _bounds.getWest(), _bounds.getNorth(), _bounds.getEast());
                }
            }
        });
        return null; // This component does not render anything
    }

    // if there are user field, set the bounds of the map to the bounds of the user fields
    //bounds.current = OregonBounds;
    //if (userFields.length > 0)
    //    zoomToUserFields();

    return (
        <>
            <Button type="primary" style={{ marginLeft: '1em', marginBottom: '1em' }} onClick={handleGetLocation}>
                Use My Location
            </Button>
            <Text>&nbsp;-- OR -- Pick from the map below</Text>
            {showMap && (
                <Button type="primary" style={{ marginLeft: '1em', marginBottom: '1em' }} onClick={handleToggleMap}>
                    Hide the Map
                </Button>
            )}
            {!showMap && (
                <Button type="primary" style={{ marginLeft: '1em', marginBottom: '1em' }} onClick={handleToggleMap}>
                    Show the Map
                </Button>
            )}
            <br />

            {showMap && (
                <div style={{ fontSize: 'medium', width: '100%' }}>
                    <Text>Tap the map below to see fields in your area.</Text>
                    <MapContainer
                        ref={setMap}
                        zoomBounds={zoomBounds}
                        setZoomBounds={setZoomBounds}
                        style={{ width: '100%', height: "480px" }}
                        scrollWheelZoom={false}
                        zoomControl={true}
                        doubleClickZoom={false}
                        dragging={true}
                        touchZoom={true}
                        boxZoom={true}
                        keyboard={false}
                    >
                        <LayersControl position="topright">
                            <BaseLayer checked name="OpenStreetMap">
                                <TileLayer
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a> contributors'
                                />
                            </BaseLayer>
                            <BaseLayer name="Satellite">
                                <TileLayer
                                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                                    attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
                                />
                            </BaseLayer>
                            <BaseLayer name="Terrain">
                                <TileLayer
                                    url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
                                    attribution='Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="https://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)'
                                />
                            </BaseLayer>
                        </LayersControl>
                        <SearchLocation provider={new OpenStreetMapProvider()} />
                        {userFields.map((feature, idx) => {
                            // Convert [lng, lat] to [lat, lng] for Leaflet
                            const coords = feature.geometry.coordinates[0].map(([lng, lat]) => [lat, lng]);

                            let color = feature.id === currentField?.id ? SELECTED_FIELD_COLOR : MY_FIELDS_COLOR;
                            let fillOpacity = feature.id === currentField?.id ? 0.25 : 0.0;

                            return (
                                <Polygon
                                    key={idx}
                                    positions={coords}
                                    pathOptions={{
                                        color: color,
                                        fillColor: SELECTED_FIELD_COLOR,
                                        fillOpacity: fillOpacity,
                                        weight: 5
                                    }}
                                    eventHandlers={{
                                        mouseover: (e) => {
                                            e.target.setStyle({
                                                color: "#f5bd4d",
                                                fillColor: "#d9ff00",
                                                fillOpacity: 0.25,
                                                weight: 8
                                            });
                                        },
                                        mouseout: (e) => {
                                            e.target.setStyle({
                                                color: color,
                                                fillColor: "#000000",
                                                fillOpacity: 0.0,
                                                weight: 5
                                            });
                                        },
                                        click: () => {
                                            //addUserField(feature);
                                            //message.success(`Field ${feature.properties.field_id} added to your field list.`);
                                        }
                                    }}
                                >
                                    <Popup>
                                        <div>
                                            <strong>Field ID:</strong> {feature.id}<br />
                                            <strong>Area:</strong> {feature.area_ac.toFixed(2) || "N/A"} Acres <br />
                                            <strong>Name:</strong> {feature.field_name || "N/A"}<br />
                                            {feature.field_description && (<>
                                                <strong>Description:</strong> {feature.field_description}<br />
                                            </>)
                                            }
                                            <strong>Crop:</strong> {feature.current_crop || "N/A"}<br />
                                            <strong>Agrimet Station:</strong> {feature.agrimet_station || "N/A"}<br />
                                            <strong>OpenET ID:</strong> {feature.openET_id || "N/A"}
                                        </div>
                                        <br />
                                        <div style={{ textAlign: 'center' }}>
                                            <Button type='primary'
                                                onClick={() => {
                                                    // Set the current field to the selected field and close the popup
                                                    const selectedField = userFields.find(f => f.id === feature.id);
                                                    if (selectedField) {
                                                        setCurrentField(selectedField);
                                                    }
                                                    map.closePopup();
                                                }}
                                            > Open Field
                                            </Button>
                                        </div>

                                    </Popup>
                                </Polygon>
                            );
                        })}


                        {availFields.map((feature, idx) => {
                            // don't show user fields
                            if (feature.properties.is_user_field) {
                                return null;
                            }
                            // Convert [lng, lat] to [lat, lng] for Leaflet
                            const coords = feature.geometry.coordinates[0].map(([lng, lat]) => [lat, lng]);
                            const zoomLevel = map ? map.getZoom() : 0;
                            const showLabel = zoomLevel > 12;
                            return (
                                <Polygon
                                    key={idx}
                                    positions={coords}
                                    pathOptions={{
                                        color: AVAIL_FIELDS_COLOR,
                                        fillColor: AVAIL_FIELDS_COLOR,
                                        fillOpacity: 0.0,
                                        weight: 2
                                    }}
                                    eventHandlers={{
                                        mouseover: (e) => {
                                            e.target.setStyle({
                                                color: "#f5bd4d",
                                                fillColor: "#d9ff00",
                                                fillOpacity: 0.25,
                                                weight: 3
                                            });
                                        },
                                        mouseout: (e) => {
                                            e.target.setStyle({
                                                color: AVAIL_FIELDS_COLOR,
                                                fillColor: AVAIL_FIELDS_COLOR,
                                                fillOpacity: 0.0,
                                                weight: 2
                                            });
                                        },
                                        click: () => {
                                            // addUserField(feature);
                                            // message.success(`Field ${feature.properties.field_id} added to your field list.`);
                                        }
                                    }}
                                >
                                    {showLabel && (
                                        <LeafletTooltip permanent direction="center" className="">
                                            {feature.properties.field_id}
                                        </LeafletTooltip>
                                    )}
                                    <Popup>
                                        <div>
                                            <strong>Field ID:</strong> {feature.properties.OPENET_ID}<br />
                                            Area: {feature.properties.Acres.toFixed(2) || "N/A"} Acres <br /><br />

                                            <Button type='primary'
                                                onClick={() => {
                                                    addUserField(feature);
                                                    message.success(`Field ${feature.properties.OPENET_ID} added to your field list.`);
                                                    map.closePopup();
                                                }}
                                            >
                                                Claim this field
                                            </Button>

                                        </div>
                                    </Popup>
                                </Polygon>
                            );
                        })}

                        {/*
                        {false && userLocation.current && userLocation.current.lat && userLocation.current.lng && (
                            <Circle
                                center={userLocation.current}
                                radius={12000}
                                pathOptions={{
                                    color: "#222",
                                    fillColor: "#222",
                                    fillOpacity: 0.2,
                                    weight: 2,
                                }}
                            >
                                <Popup>
                                    <div>
                                        <strong>Your Location</strong><br />
                                        Lat: {userLocation.current.lat.toFixed(4)}, Lng: {userLocation.current.lng.toFixed(4)}
                                    </div>
                                </Popup>
                            </Circle>
                        )}
                            */}
                        <ScaleControl />
                        <MapEventHandler />
                        <MapLegend />
                    </MapContainer>
                </div>
            )}
        </>
    );
};

const CropDefinitionForm = ({ field, form, model, cropProps, setUserFields }) => {
    const [selectedCropCode, setSelectedCropCode] = useState(field ? field.current_crop : 'ALFP');  // default to ALFP if no field is selected
    //const [cropCoefficients, setCropCoefficients] = useState({});   /// crop coefficient data for all crops, keyed by crop code, from agwater JSON
    //const [cropCoefficients, setCropCoefficients] = useState({});   /// crop coefficient data for all crops, keyed by crop code, from agwater JSON


    const onCropChange = (cropCode) => {
        const crop = cropProps.crops[cropCode];  // get the crop object from the cropProps array based on the selected crop code
        //const yearStart = dayjs().startOf('year');
        if (model === "fao56" && crop.model_parameters && crop.model_parameters.fao56) {
            // update the form to reflect the new crop model parameters
            const cropParams = crop.model_parameters.fao56;

            for (let [paramName, paramValue] of Object.entries(cropParams)) {
                if (paramName == 'Crop')
                    continue;

                // set the form value for the form item that matches the paramName to the paramValue
                form.setFieldValue(paramName, paramValue);
            }
        }
        field.is_dirty = true;
        field.current_crop = cropCode;  // update the field's current_crop property to the selected crop code
        setUserFields(prevFields => {
            return prevFields.map(f => f.id === field.id ? field : f);
        });
        return true;
    }

    // Get the crop codes and create options for the Select component for selecting a crop to display its crop coefficients
    try {
        const cropCodes = Object.keys(cropProps.crops);
        const cropOptions = cropCodes.map((code) => {
            const crop = cropProps.crops[code];
            return {
                value: code,
                label: crop.name ? `${crop.name} (${code})` : code
            };
        });

        const selectedCode = selectedCropCode !== null ? selectedCropCode : cropCodes[0];
        const SelectCrop = () => {
            return (
                <div style={{ marginBottom: '16px' }}>
                    <label style={{ marginRight: '8px' }}>Select Crop:</label>
                    <Select
                        value={selectedCode}
                        options={cropOptions}
                        onChange={(value) => {
                            setSelectedCropCode(value);
                            onCropChange(value);
                        }}
                        style={{ width: '300px' }}
                    />
                </div>
            )
        };

        const cropFormItems = [];
        if (model === "fao56") {
            cropFormItems.push({
                section: "Crop Coefficients", fields: [
                    { label: 'Initial Kc', name: 'Kcmini', type: 'Input', inputType: 'number', addonAfter: null },
                    { label: 'Mid Season Kc', name: 'Kcmmid', type: 'Input', inputType: 'number', addonAfter: null },
                    { label: 'Final Kc', name: 'Kcmend', type: 'Input', inputType: 'number', addonAfter: null }
                ]
            });
            cropFormItems.push({
                section: 'Crop Development', fields: [
                    { label: 'Planting Date', name: 'planting_date', type: 'DatePicker' },
                    { label: 'Initial Stage Length', name: 'Lini', type: 'Input', inputType: 'number', addonAfter: 'days' },
                    { label: 'Development Stage Length', name: 'Ldev', type: 'Input', inputType: 'number', addonAfter: 'days' },
                    { label: 'Mid-Season Stage Length', name: 'Lmid', type: 'Input', inputType: 'number', addonAfter: 'days' },
                    { label: 'Late Stage Length', name: 'Lend', type: 'Input', inputType: 'number', addonAfter: 'days' },
                ]
            });
            cropFormItems.push({
                section: 'Crop Characteristics', fields: [
                    { label: 'Initial Plant Height', name: 'hini', type: 'Input', inputType: 'number', addonAfter: 'meters' },
                    { label: 'Maximum Plant Height', name: 'hmax', type: 'Input', inputType: 'number', addonAfter: 'meters' },
                    { label: 'Initial Rooting Depth', name: 'Zrini', type: 'Input', inputType: 'number', addonAfter: 'meters' },
                    { label: 'Maximum Rooting Depth', name: 'Zrmax', type: 'Input', inputType: 'number', addonAfter: 'meters' },
                    { label: 'Depletion Factor', name: 'pbase', type: 'Input', inputType: 'number', addonAfter: 'meters' }
                ]
            });
        }
        else if (model === "fao56enh") {
            cropFormItems.push({
                section: "Crop Coefficients", fields: [
                    { label: 'Initial Kc', name: 'Kcmini', type: 'Input', inputType: 'number', addonAfter: null },
                ]
            });
        }

        return (
            <>
                <SelectCrop />

                <Title level={5}>Crop Coefficients</Title>
                <CropCoefficientsChart
                    cropCoefficientData={cropProps.crops[selectedCode].crop_coefficient_data}
                    showTable={false}
                />
                <br />

                {BuildFormItems(cropFormItems)}
            </>
        )

    }
    catch (e) {
        return (<div>Error loading crop data: {e.message}</div>);
    }
};



const FieldDefinition = ({ user_guid, userFields, setUserFields, soilProps, cropProps, setCropProps, model }) => {

    const [currentField, setCurrentField] = useState(null);   // field object being edited
    const [zoomBounds, setZoomBounds] = useState(OregonBounds);  // current zoom level of the map
    // a field object has properties defined in the 'addUserField' function

    const zoomToUserFields = () => {
        if (userFields.length > 0) {
            const bounds = userFields.reduce((acc, field) => {
                if (field.geometry && field.geometry.coordinates) {
                    const coords = field.geometry.coordinates[0].map(([lng, lat]) => [lat, lng]);
                    const latLngs = coords.map(coord => L.latLng(coord[0], coord[1]));
                    return acc.extend(L.latLngBounds(latLngs));
                }
                return acc;
            }, L.latLngBounds());
            bounds.current = bounds;
            setZoomBounds(bounds);
            //zoomBmap.fitBounds(bounds.pad(0.05)); // Add some padding around the bounds
        }
    };

    const stationCropData = useRef([]); // station crop data (e.g. planting dates, harvest dates,
    // recent water use) for all crops at station.  This is used to generate the crop water use chart
    // and the tabular crop information data, and is fetched from the API when a station is selected. 
    // It is stored in a ref to avoid unnecessary re-renders of the component when the data is updated.



    //const [dirtyFields, setDirtyFields] = useState([]); // Track dirty fields for saving

    const [form] = Form.useForm();

    // add a user field
    const addUserField = (feature) => {

        const year = new Date().getFullYear();

        const soil_layers = [{
            layer_index: 0,
            field_capacity: 0.3,
            wilting_point: 0.15,
            porosity: 0.4,
            frac_sand: 0.4,
            frac_silt: 0.4,
            frac_clay: 0.2,
            depth: 120,
            soil_type: 'loam'
        }]

        const center = getCentroid(feature.geometry);
        const field = {
            id: -1,  // temporary id until the server assigns a unique id
            openET_id: feature.properties.OPENET_ID || null,
            user_guid: user_guid,
            field_name: 'Field ' + (userFields.length + 1),
            field_description: '',
            agrimet_station: getNearestStation(center[0], center[1]) || "Unknown",
            field_id: feature.properties.field_id,
            area_ac: feature.properties.Acres || 0,
            current_year: year,
            current_crop: 'ALFP',
            irrigation_type: 'sprinkler',
            irrigation_strategy: 1,
            management_allowable_depletion: 0.15,
            planting_date: dayjs('' + year + '-04-01'),    // YYYY-MM-DD format for the current year
            emergence_date: dayjs('' + year + '-04-15'),
            maturity_date: dayjs('' + year + '-09-15'),
            end_of_growing_season_date: dayjs('' + year + '-10-15'),
            soil_layers: soil_layers,
            model_parameters: {},
            centroid: center,
            geometry: feature.geometry,
            is_dirty: false, // mark as dirty for saving later
        }

        uploadUserField(field);  // upload the field to the server

        setCurrentField(field);   // make the added field the current field being edited

        // add to the list of fields in the userFields state variable.  This will trigger a re-render of the component and display the field on the map.
        setUserFields((userFields) => {
            //message.success("Field added to your list of fields");
            field.is_dirty = true; // mark as dirty for saving later

            return [...userFields, field];
        });
    };

    function getDistance(lat1, lon1, lat2, lon2) {
        // Haversine formula
        const R = 6371000; // meters
        const pi = Math.PI;
        const phi1 = lat1 * pi / 180;
        const phi2 = lat2 * pi / 180;
        const dPhi = (lat2 - lat1) * pi / 180;
        const dLambda = (lon2 - lon1) * pi / 180;
        const a = Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
            Math.cos(phi1) * Math.cos(phi2) *
            Math.sin(dLambda / 2) * Math.sin(dLambda / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c; // in meters
    }

    const getNearestStation = (latitude, longitude) => {
        // Find nearest AgriMet station by checking the distance of each station
        // to the given latitude and longitude
        let minDist = Infinity;
        let nearestStation = null;
        stationData.features.forEach(feature => {
            const coords = feature.geometry.coordinates;
            const dist = getDistance(latitude, longitude, coords[1], coords[0]);
            if (dist < minDist) {
                minDist = dist;
                nearestStation = feature.properties.siteid;
            }
        });
        if (nearestStation) {
            console.log(`Nearest Agrimet station selected: ${nearestStation}`);
        }
        return nearestStation;
    }

    const removeUserField = (e) => {
        try {
            const fieldID = e.currentTarget.id.slice(2); // remove the 'r_' prefix
            const field = userFields.find(f => f.properties.field_id === fieldID);
            if (!field) {
                message.error("Field not found for removing.");
                return;
            }
            // post the response to the server
            const user_guid = field.properties.user_guid;
            const field_id = field.properties.field_id;

            fetch(`https://agwater.org:5556/fms/userField?user_guid=${user_guid}&field_id=${field_id}`, {
                method: "DELETE",
                headers: {
                    "X-API-Key": secrets.fms_api_key,
                    "Content-Type": "application/json"
                },
                //body: JSON.stringify(data),
            })
                .then(response => {
                    if (!response.ok) {
                        throw new Error("Failed to delete field data.");
                    }
                    return response.json();
                })
                .then(() => {
                    message.success("Field removed successfully.");
                    // Filter out the removed field from userFields
                    setUserFields(prevFields => prevFields.filter(f => f.properties.field_id !== fieldID));
                })
                .catch(error => {
                    console.error("Error removing field:", error);
                    message.error("Failed to remove field data.");
                });
        }
        catch (e) {
            console.error(e);
        }
        e.stopPropagation();
    }

    const saveUserField = (e) => {
        e.stopPropagation();

        const fieldID = parseInt(e.currentTarget.id.slice(2)); // remove the 's_' prefix
        const field = userFields.find(f => f.id === fieldID);
        if (!field) {
            message.error("Field not found for saving.");
            return;
        }

        try {
            uploadUserField(field);
        }
        catch (error) {
            console.error("Error saving user field:", error);
            message.error("Failed to save user field.");
        }
    };

    const uploadUserField = (field) => {
        try {
            // post the response to the server
            // the 'field' is the field in userFields that includes properties defining the field,
            // including the geometry, and the user_guid, field_id, and other properties
            const data = {
                openET_id: field.openET_id,
                user_guid: field.user_guid,
                field_name: field.field_name,
                field_description: field.field_description,
                agrimet_station: field.agrimet_station,
                area_ac: field.area_ac,
                current_year: field.current_year,
                current_crop: field.current_crop,
                irrigation_type: field.irrigation_type,
                irrigation_strategy: field.irrigation_strategy,
                management_allowable_depletion: field.management_allowable_depletion,
                planting_date: field.planting_date.format('YYYY-MM-DD'),
                emergence_date: field.emergence_date.format('YYYY-MM-DD'),
                maturity_date: field.maturity_date.format('YYYY-MM-DD'),
                end_of_growing_season_date: field.end_of_growing_season_date.format('YYYY-MM-DD'),
                soil_layers: field.soil_layers,
                model_parameters: field.model_parameters,
        
                //centroid: field.centroid,
                geometry: JSON.stringify(field.geometry), // send the geometry as well
            };
            if (field.id && field.id >= 0)
                data.id = field.id;  // include the id if it exists, for updating an existing field

            fetch("https://agwater.org:5556/fms/userField", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "X-API-Key": secrets.fms_api_key
                },
                body: JSON.stringify(data),
            })
                .then(response => {
                    if (!response.ok) {
                        throw new Error("Failed to save field data.");
                    }
                    return response.json();
                })
                .then(result => {
                    message.success("Field saved successfully.");
                    // Update the userFields state with the saved field
                    field.id = result.id; // update the id with the response id
                    setUserFields(prevFields => prevFields.map(f => f.id === field.id ? { ...f, is_dirty: false } : f));
                })
                .catch(error => {
                    console.error("Error saving field:", error);
                    message.error("Failed to save field data.");
                });
        }
        catch (e) {
            console.error(e);
        }
    }


    const getFormInitialValues = (field) => {
        const formValues = {};
        // common properties
        formValues.field_name = field.field_name;
        formValues.field_description = field.field_description;
        formValues.area_ac = field.area_ac;
        formValues.agrimet_station = field.agrimet_station;
        formValues.management_allowable_depletion = field.management_allowable_depletion;
        formValues.current_year = field.current_year;
        formValues.irrigation_type = field.irrigation_type;

        // crop information
        formValues.current_crop = field.current_crop;  // crop code
        formValues.planting_date = dayjs(field.planting_date);
        formValues.emergence_date = dayjs(field.emergence_date);
        formValues.maturity_date = dayjs(field.maturity_date);
        formValues.end_of_growing_season_date = dayjs(field.end_of_growing_season_date);

        if (model === "fao56") {



            // thetaFC : float, optional, default = 0.250
            // thetaWP : float, optional, default = 0.100
            // theta0  : float, optional, default = 0.100
            // pbase   : float, optional, default = 0.50
            // Ze      : float, optional, default = 0.10
            // REW     : float, optional, default = 8.0
            // CN2     : int  , optional, default = 70

            formValues.Kcmini = field?.model_parameters?.fao56?.Kcmini ?? 0.35;
            formValues.Kcmmid = field?.model_parameters?.fao56?.Kcmmid ?? 1.15;
            formValues.Kcmend = field?.model_parameters?.fao56?.Kcmend ?? 0.60;
            formValues.Kcbini = field?.model_parameters?.fao56?.Kcbini ?? 0.15;
            formValues.Kcbmid = field?.model_parameters?.fao56?.Kcbmid ?? 1.10;
            formValues.Kcbend = field?.model_parameters?.fao56?.Kcbend ?? 0.50;
            formValues.Lini = field?.model_parameters?.fao56?.Lini ?? 25;
            formValues.Ldev = field?.model_parameters?.fao56?.Ldev ?? 50;
            formValues.Lmid = field?.model_parameters?.fao56?.Lmid ?? 50;
            formValues.Lend = field?.model_parameters?.fao56?.Lend ?? 25;
            formValues.hini = field?.model_parameters?.fao56?.hini ?? 0.010;
            formValues.hmax = field?.model_parameters?.fao56?.hmax ?? 1.20;
            formValues.Zrini = field?.model_parameters?.fao56?.Zrini ?? 0.20;
            formValues.Zrmax = field?.model_parameters?.fao56?.Zrmax ?? 1.40;
        }
        else if (model === "fao56enh") {
            //management_allowable_depletion: field.properties.management_allowable_depletion,
            //emergence_date: dayjs(field.properties.emergence_date),
            //cover_over_10pct_date: dayjs(field.properties.cover_over_10pct_date),
            //cover_over_70pct_date: dayjs(field.properties.cover_over_70pct_date),
            //maturity_date: dayjs(field.properties.maturity_date),
            //end_of_growing_season_date: dayjs(field.properties.end_of_growing_season_date),
            //root_depth_start: field.properties.root_depth_start,
            //max_managed_root_depth: field.properties.max_managed_root_depth,
            //init_crop_coeff: field.properties.init_crop_coeff,
            //final_crop_coeff: field.properties.final_crop_coeff,
        }
        else if (model === 'aquacrop') {
            //emergence_date: dayjs(field.properties.emergence_date),
            //cover_over_10pct_date: dayjs(field.properties.cover_over_10pct_date),
            //cover_over_70pct_date: dayjs(field.properties.cover_over_70pct_date),
            //maturity_date: dayjs(field.properties.maturity_date),
            //end_of_growing_season_date: dayjs(field.properties.end_of_growing_season_date),
            //root_depth_start: field.properties.root_depth_start,
            //max_managed_root_depth: field.properties.max_managed_root_depth,
            //init_crop_coeff: field.properties.init_crop_coeff,
            //final_crop_coeff: field.properties.final_crop_coeff,
        }
        return formValues;
    };

    const getUserFieldItems = () => {
        const items = userFields.map((field) => {
            const id = field.id;
            return {
                key: field.id,
                label: (<> <span>Field: {field.field_name}</span>
                    <Tooltip title="Delete this field" color='blue'>
                        <DeleteTwoTone key={'r_' + id} id={'r_' + id} style={{ float: 'right', marginLeft: '0.5em', fontSize: '1.5em' }} onClick={removeUserField} />
                    </Tooltip>

                    {field.is_dirty && <Tooltip title="Save Changes to this field" color='blue'>
                        <CheckCircleTwoTone key={'s_' + id} id={'s_' + id} style={{ float: 'right', marginLeft: '0.5em', fontSize: '1.5em' }} onClick={saveUserField} />
                    </Tooltip>}
                </>),
                children: (
                    <>
                        {field.is_dirty && (<><Text type="danger">This field has unsaved changes.</Text><br /></>)}
                        <span>Field ID: {field.id || "pending"}</span><br />
                        <span>OpenET ID: {field.openET_id}</span><br />
                        <span>Field Area: {field.area_ac.toFixed(2)} ac</span>
                        <Divider size='small' />
                        <Form
                            form={form}
                            layout="vertical"
                            style={{ width: '100%' }}
                            onValuesChange={(values) => {
                                // Update the field properties with the new values
                                field = { ...field, ...values };
                                field.is_dirty = true; // mark as dirty for saving later
                                // update the userFields state with the updated field
                                setUserFields(prevFields => prevFields.map(f => f.id === field.id ? field : f));
                            }}
                            initialValues={getFormInitialValues(field)}
                        >
                            <Collapse
                                defaultActiveKey={currentField ? currentField.id : null}
                                accordion={true}
                                items={[
                                    {
                                        key: 'fielddef',
                                        label: 'Basic Field Information',
                                        children: <>
                                            <Form.Item label={<><span>Field Name</span><MoreInfo id='field_name' /></>} name="field_name" rules={[{ required: true, message: "Field name is required" }]}>
                                                <Input maxLength={63} />
                                            </Form.Item>

                                            <Form.Item label={<><span>Field Description</span><MoreInfo id='field_description' /></>} name="field_description">
                                                <Input.TextArea rows={2} placeholder="Add a description of your field here" maxLength={127} />
                                            </Form.Item>

                                            <Form.Item label={<><span>Closest Agrimet Station</span><MoreInfo id='agrimet_station' /></>} name="agrimet_station" rules={[{ required: true, message: "Field name is required" }]}>
                                                <Input />
                                            </Form.Item>
                                            <Form.Item label={<><span>Irrigation System Type</span><MoreInfo id='irrigation_type' /></>} name="irrigation_type">
                                                <Select>
                                                    <Option value="sprinkler">Sprinkler</Option>
                                                    <Option value="drip">Drip</Option>
                                                    <Option value="flood">Flood</Option>
                                                    <Option value="other">Other</Option>
                                                </Select>
                                            </Form.Item>
                                        </>
                                    },
                                    {
                                        key: 'cropdef',
                                        label: 'Cropping System',
                                        children: <CropDefinitionForm field={field} form={form} model={model}
                                            cropProps={cropProps} setUserFields={setUserFields} />
                                    },
                                    {
                                        key: 'soildef',
                                        label: 'Soils',
                                        children: <SoilLayers field={field} form={form} soilProps={soilProps} setUserFields={setUserFields} buildFormItems={BuildFormItems} />
                                    },
                                    {
                                        key: 'irrigation_schedule',
                                        label: 'Irrigation Schedule',
                                        children: (
                                            <IrrigationTable
                                                dataSource={field.model_parameters.irrigation_events || []}
                                                rowKey={(record) => record.id || `${record.date}-${record.irrigationAmount}`}
                                                onChange={(nextSchedule) => {
                                                    const updatedField = {
                                                        ...field,
                                                        is_dirty: true,
                                                        model_parameters: {
                                                            ...field.model_parameters,
                                                            irrigation_events: nextSchedule,
                                                        },
                                                    };

                                                    setUserFields((prevFields) =>
                                                        prevFields.map((f) =>
                                                            f.id === field.id ? updatedField : f
                                                        )
                                                    );
                                                }}
                                                onEdit={() => {
                                                    message.info("Edit irrigation schedule row is not implemented yet.");
                                                }}
                                                onDelete={() => {
                                                    message.info("Delete irrigation schedule row is not implemented yet.");
                                                }}
                                            />
                                        )
                                    },


                                ]}
                                style={{ width: '100%' }}
                            />
                            < br />
                            {
                                field.is_dirty && (
                                    <Form.Item>
                                        <Button type="primary" htmlType="submit" style={{}}>Save Changes</Button>
                                    </Form.Item>
                                )
                            }
                        </Form >
                    </>
                )
            };
        });
        return items;
    };


    return (
        <>
            <Title level={4}>Field Definition</Title>
            <Paragraph>This section allows you to define your fields, included field descriptions, information about the crop being grown,
                and basic irrigation and soil information for each field you manage.  Use the map below to identify your fields.
                These will be associated with your account.  Once your fields have been selected, they will be in your fields list
                used in the Farm Management System to manage your fields and crops.  You can further describe these fields below.
            </Paragraph>
            <Divider size='small' orientation='left' >Locate your field(s) on the interactive map below</Divider>
            <br/>
            <Row gutter={16}>
                <Col sm={24} md={12} lg={12} xl={12} style={{ width: '100%' }}>
                    <FieldLocator userFields={userFields} addUserField={addUserField} currentField={currentField}
                        setCurrentField={setCurrentField} zoomBounds={zoomBounds} setZoomBounds={setZoomBounds} />
                </Col>
                <Col sm={24} md={12} lg={12} xl={12} style={{ width: '100%' }} className="field-card-panel">
                    <Divider size='small' orientation="left">Describe your fields by selecting them below</Divider>
                    <Paragraph>Expand your fields by tapping/clicking on field name,  Fill out the forms and
                        save the updated field definitions when complete.</Paragraph>

                    <Collapse
                        activeKey={currentField ? currentField.id : null}
                        items={getUserFieldItems()}
                        onChange={key => {
                            // key[0] is the field.id of the selected field
                            if (!key || key.length === 0) {
                                setCurrentField(null);
                                return;
                            }
                            const field = userFields.find(f => f.id === parseInt(key[0]));
                            console.log("Selected field:", key[0]);
                            console.log("Field data:", field);
                            setCurrentField(field);
                            zoomToUserFields();  // zoom to the selected field on the map
                        }}
                        style={{ width: '100%', overflowY: 'auto' }}
                    />
                </Col>
            </Row>
        </>
    );
};

export default FieldDefinition;
