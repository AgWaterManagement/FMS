//import { useState, useRef, useEffect } from "react";
import { Row, Col, Button, Form, Input, DatePicker, Divider, Tooltip, Typography, Space, Collapse, Select } from "antd";

import MoreInfo from "../common/MoreInfo";

const SoilLayers = ({ field, form, soilProps, setUserFields, buildFormItems }) => {
        
    const soilFormItems = [];
    for (let layerIndex = 0; layerIndex < field.soil_layers.length; layerIndex++) {
        soilFormItems.push({
            section: "Layer Properties", fields: [
                { label: 'Field Capacity', name: `field_capacity_${layerIndex}`, type: 'Input', inputType: 'number', addonAfter: "in/ft" },
                { label: 'Wilting Point', name: `wilting_point_${layerIndex}`, type: 'Input', inputType: 'number', addonAfter: "in/ft" },
                { label: 'Initial Water Content', name: `initial_water_content_${layerIndex}`, type: 'Input', inputType: 'number', addonAfter: "in/ft" },
                { label: 'Layer Depth', name: `depth_${layerIndex}`, type: 'Input', inputType: 'number', addonAfter: 'cm' },
                ]
        });
        soilFormItems.push({
            section: "Soil Texture", fields: [
                { label: 'Porosity', name: `porosity_${layerIndex}`, type: 'Input', inputType: 'number', addonAfter: 'fraction' },
                { label: 'Fraction Sand', name: `frac_sand_${layerIndex}`, type: 'Input', inputType: 'number', addonAfter: 'fraction' },
                { label: 'Fraction Silt', name: `frac_silt_${layerIndex}`, type: 'Input', inputType: 'number', addonAfter: 'fraction' },
                { label: 'Fraction Clay', name: `frac_clay_${layerIndex}`, type: 'Input', inputType: 'number', addonAfter: 'fraction' }
            ]
        });
    }

    //const soilFormItems2 = [];
    //for (let layerIndex = 0; layerIndex < field.soil_layers.length; layerIndex++) {
    //    soilFormItems2.push( [
    //            { label: 'Field Capacity', name: `field_capacity_${layerIndex}`, type: 'Input', inputType: 'number', units: "in/ft", value: field.soil_layers[layerIndex].field_capacity },
    //            { label: 'Wilting Point', name: `wilting_point_${layerIndex}`, type: 'Input', inputType: 'number', units: "in/ft", value: field.soil_layers[layerIndex].wilting_point },
    //            { label: 'Initial Water Content', name: `initial_water_content_${layerIndex}`, type: 'Input', inputType: 'number', units: "in/ft", value: field.soil_layers[layerIndex].initial_water_content },
    //            { label: 'Porosity', name: `porosity_${layerIndex}`, type: 'Input', inputType: 'number', units: 'fraction', value: field.soil_layers[layerIndex].porosity },
    //            { label: 'Fraction Sand', name: `frac_sand_${layerIndex}`, type: 'Input', inputType: 'number', units: 'fraction', value: field.soil_layers[layerIndex].frac_sand },
    //            { label: 'Fraction Silt', name: `frac_silt_${layerIndex}`, type: 'Input', inputType: 'number', units: 'fraction', value: field.soil_layers[layerIndex].frac_silt },
    //            { label: 'Fraction Clay', name: `frac_clay_${layerIndex}`, type: 'Input', inputType: 'number', units: 'fraction', value: field.soil_layers[layerIndex].frac_clay }
    //        ]
    //    ); 
    //}



    // <Select> click handler to update the soil type and related properties in the userFields state
    // value = `sl_${layer.layer_index}_${soil.name}
    // field values = 
    const onSoilChange = (value) => {
        const parts = value.split('_');
        const layerIndex = parseInt(parts[1], 10);
        const soilName = parts.slice(2).join('_'); // Join the remaining parts to get the soil name
        const soil = soilProps.soils[soilName];

        // update the form values for the soil properties
        form.setFieldValue(`soil_type_${layerIndex}`, soil?.label || 'loam');
        form.setFieldValue(`field_capacity_${layerIndex}`, soil?.field_capacity || 0.3);
        form.setFieldValue(`wilting_point_${layerIndex}`, soil?.wilting_point || 0.15);
        form.setFieldValue(`initial_water_content_${layerIndex}`, soil?.initial_water_content || 0.8);
        form.setFieldValue(`porosity_${layerIndex}`, soil?.porosity || 0.4);
        form.setFieldValue(`frac_sand_${layerIndex}`, soil?.frac_sand || 0.4);
        form.setFieldValue(`frac_silt_${layerIndex}`, soil?.frac_silt || 0.4);
        form.setFieldValue(`frac_clay_${layerIndex}`, soil?.frac_clay || 0.2);
        form.setFieldValue(`depth_${layerIndex}`, soil?.depth || 120); // cm

        // update the userFields state with the new soil properties for the selected layer
        field.soil_layers[layerIndex] = {
            ...field.soil_layers[layerIndex],
            soil_type: soil?.label || 'loam',
            field_capacity: soil?.field_capacity || 0.3,
            wilting_point: soil?.wilting_point || 0.15,
            initial_water_content: soil?.initial_water_content || 0.8,
            porosity: soil?.porosity || 0.4,
            frac_sand: soil?.frac_sand || 0.4,
            frac_silt: soil?.frac_silt || 0.4,
            frac_clay: soil?.frac_clay || 0.2,
            depth: soil?.depth || 120
        };

        setUserFields(prevFields => {
            return prevFields.map(f => {
                if (f.id === field.id) {
                    return {
                        ...f,
                        is_dirty: true,
                    }
                }
                else {
                    return f;
                }
            });
        });

        return true;
    }

    return (
        <>
            <Collapse
                defaultActiveKey={field ? `layer_${field.soil_layers[0].layer_index}` : null}
                accordion={true}
                items={field.soil_layers?.map((layer, index) => ({
                    key: `layer_${layer.layer_index}`,
                    label: `Layer ${layer.layer_index}`,
                    children:
                        <>
                            <Form.Item label={<><span>Soil Type</span><MoreInfo id='soil_type' /></>} name={`sl_${layer.layer_index}_soil_type`}>
                                <Select
                                    value={`sl_${layer.layer_index}_${layer.soil_type}`}
                                    onChange={onSoilChange} 
                                    placeholder="Select Soil Type"
                                    options={Object.entries(soilProps.soils).map(entry => {
                                        const [name, soil] = entry;
                                        return {
                                            key: `sl_${layer.layer_index}_${name}`,
                                            label: soil.label,
                                            value: `sl_${layer.layer_index}_${name}`
                                        }
                                    })
                                } />
                            </Form.Item>

                            {/* <PropertySheet properties={soilFormItems2[index]} onChange={(updated) => console.log(updated)}/> */}

                            {buildFormItems(soilFormItems.slice(index*2, index*2 + 2))}
                        </>
                }))
                }
            />
            <Button type="primary" style={{ marginTop: '1em' }} onClick={() => {
                // add a new soil layer to the field
                const newLayerIndex = field.soil_layers.length; 
                const newLayer = {
                    layer_index: newLayerIndex,
                    soil_type: 'loam',
                    wilting_point: 0.15,
                    porosity: 0.4,
                    frac_sand: 0.4,
                    frac_silt: 0.4,
                    frac_clay: 0.2,
                    depth: 120
                };
                setUserFields(prevFields => {
                    return prevFields.map(f => {
                        if (f.id === field.id) {
                            return {
                                ...f,
                                is_dirty: true,
                                soil_layers: [...f.soil_layers, newLayer]
                            }
                        }
                        else {
                            return f;
                        }
                    });
                }
                );
            }}>
                Add Soil Layer
            </Button>
        </>
    )
};


export default SoilLayers;