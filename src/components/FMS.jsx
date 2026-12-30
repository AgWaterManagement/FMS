import { useState, useEffect, useRef } from "react";
import { Tabs, Typography, Select, message } from "antd";

import "./FMS.css"; // Assuming you have a CSS file for styles

import Start from "./Start";
import FieldDefinition from "./field_definition/FieldDefinition"
import Dashboard from "./dashboard/Dashboard";
import Planning from "./planning/Planning";

import { secrets } from "../secrets"; // Import the secrets.json file

import Loading from "./Loading";


const { Title } = Typography;

import { EditTwoTone } from '@ant-design/icons';
import { DashboardTwoTone } from '@ant-design/icons';
import { FundTwoTone } from '@ant-design/icons';
import { SearchOutlined } from '@ant-design/icons';
import { CaretRightOutlined } from '@ant-design/icons';
import { CaretLeftOutlined } from '@ant-design/icons';
//import { RightCircleFilled } from '@ant-design/icons';
//import { RightCircleFilled } from '@ant-design/icons';
//import { LeftCircleFilled } from '@ant-design/icons';

const START = 1;
const FIELD_DEFINITION = 2;
const DASHBOARD = 3;
const PLANNING = 4;

//const isDesktopOrLaptop = useMediaQuery({ query: '(min-width: 1224px)' })
//const isTabletOrMobile = useMediaQuery({ query: '(max-width: 1224px)' })
//const isMobile = useMediaQuery({ query: '(max-width: 800px)' })


//const circleIconStyle = { fontSize: "2rem", color: "#1677FF", marginLeft: "1rem", marginRight: "1rem", cursor: "pointer" };

/*
a 'userField' object has the following properties:
    id: integer
    openET_id: string
    user_guid: string
    field_name: string
    field_description: string
    agrimet_station: string
    area_ac: real
    current_year: integer
    current_crop: string - crop CODE (e.g., 'ALFP', 'WHT', etc.)
    irrigation_type: string
    irrigation_strategy: 1=by schedule, 2=autoirrigate, 3=both 
    management_allowable_depletion: real
    planting_date: dayjs object   //      string 'YYYY-MM-DD'
    emergence_date: dayjs object  //      string 'YYYY-MM-DD'
    maturity_date: dayjs object   //      string 'YYYY-MM-DD'
    end_of_growing_season_date: dayjs object  //      string 'YYYY-MM-DD'
    soil_layers: json array of soil layers with properties

    model_parameters: json object of model parameters
    geometry: POLYGON geometry object with properties
    */

const FieldManagementSystem = ({ model }) => {

    const [activeTab, setActiveTab] = useState(START);
    //const [start, setStart] = useState(true);
    const [user_guid, setUserGuid] = useState(null);
    const [userFields, setUserFields] = useState([]);  // holds the 'Fields' data for fields for this user
    const [soilProps, setSoilProps] = useState([]); // Using useRef to hold soil properties]
    const [cropProps, setCropProps] = useState([]); // Using useRef to hold crop properties - these are model-specific crop coefficients and growth stage indicators for each crop code 
    const [loading, setLoading] = useState(false);

    const userName = useRef(null);

    function getCookie(name) {
        const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
        return match ? decodeURIComponent(match[2]) : null;
    }


    // Check for user_guid cookie and redirect if present
    useEffect(() => {
        function updateCropProps(jsonResponse) {
            try {
                // populate agrimet crop coefficients with growth stage indicators list.
                const useAgrimetCropCurves = (model === "fao56") ? false : true;

                // iterate through the crop dictionary, and for each crop, 
                //  create a growth_stage_indicators_list array with 21 elements
                //  (for 0%, 5%, 10%, ..., 100% growth stages)
                if ( jsonResponse && jsonResponse.data && jsonResponse.data.crops > 0) {
                    Object.values(jsonResponse.data.crops).forEach((cropDef) => {
                        const data = [];

                        if (useAgrimetCropCurves && cropDef.agrimet && cropDef.agrimet.growth_stage_indicators) {
                            for (let i = 0; i < 21; i++) {
                                let gsiLabel = null;
                                if (i * 10 in cropDef.agrimet.growth_stage_indicators)
                                    gsiLabel = cropDef.agrimet.growth_stage_indicators[""+(i * 10)];

                                data.push({
                                    gsiFraction: i / 20,
                                    gsiLabel: gsiLabel,
                                    kc: cropDef.agrimet.crop_coefficients[i] || 0,
                                });                                
                            }
                        } 
                        else if (cropDef.model_parameters && cropDef.model_parameters.fao56) {
                            const lini = cropDef.model_parameters.fao56.Lini || 0;
                            const ldev = cropDef.model_parameters.fao56.Ldev || 0;
                            const lmid = cropDef.model_parameters.fao56.Lmid || 0;
                            //const llate = cropDef.model_parameters.fao56.Llate || 0;
                            const ltotal = cropDef.model_parameters.fao56.Total || 1;

                            data.push({
                                gsiFraction: 0,  // Planting
                                gsiLabel: 'Planting',
                                kc: cropDef.model_parameters.fao56.Kcmini || 0,
                            });
                            data.push({
                                gsiFraction: (lini + ldev + lmid) / ltotal,  // End of Mid-season Growth
                                gsiLabel: 'End of Mid-season Growth',
                                kc: cropDef.model_parameters.fao56.Kcmmid || 0,
                            });
                            data.push({
                                gsiFraction: 1,  // Harvest
                                gsiLabel: 'Harvest',
                                kc: cropDef.model_parameters.fao56.Kcmend || 0,
                            });
                        }
                        cropDef['crop_coefficient_data'] = data;
                        })
                    }
                    else {
                        console.log('No growth stage indicators available for crops');
                    }
                    
                return jsonResponse;
                }
            catch (error) {
                //info(`Error loading crop coefficients: ${error.message}`);
                console.error('Error loading crop coefficients:', error);
                return {};
            }
        }

        const userGuid = getCookie("fms_user_guid");
        userName.current = getCookie("fms_user_name") || "";
        if (userGuid) {
            setUserGuid(userGuid);
            if (activeTab == START)
                setActiveTab(FIELD_DEFINITION);
        }
        fetch("https://agwater.org:5556/fms/soils", {
            method: "GET",
            headers: { "X-API-Key": secrets.fms_api_key }
        }).then(response => {
            if (!response.ok) {
                throw new Error("Failed to retrieve soil props");
            }
            return response.json();
        }).then(result => {
            console.log(`${result.soils.length} soils props retrieved successfully`);
            setSoilProps(result.soils);
        }).catch(error => {
            console.error("Error fetching soils props:", error);
            message.error("Unable to retrieve soil properties");
        });


        fetch('https://agwater.org:5556/json?path=fms&file=crop_parameters', {
            method: "GET", headers: { "X-API-Key": secrets.fms_api_key }
        }).then(response => {
            if (!response.ok) {
                throw new Error("Failed to retrieve crop props");
            }
            return response.json();
        }).then(jsonResponse => {
            const _cropProps = updateCropProps(jsonResponse);
            if (_cropProps && _cropProps.data)
                setCropProps(_cropProps.data);
            else
                setCropProps({});
                console.log(`${Object.keys(_cropProps.data.crops || {}).length} crop props retrieved successfully`);

        }).catch(error => {
            console.error("Error fetching crop props:", error);
            message.error("Unable to retrieve crop properties");
        });
    }, [activeTab, model]);

    const dfClasses = activeTab == FIELD_DEFINITION ? "nav nav-active" : "nav";
    const dbClasses = activeTab == DASHBOARD ? "nav nav-active" : "nav";
    const plClasses = activeTab == PLANNING ? "nav nav-active" : "nav";

    return (
        <div>

            <div className='navbar'>
                <span className={dfClasses} onClick={() => { setActiveTab(FIELD_DEFINITION); }}> <EditTwoTone /> Define Fields</span>
                <span className={dbClasses} onClick={() => { setActiveTab(DASHBOARD) }}> <DashboardTwoTone /> Dashboard</span>
                <span className={plClasses} onClick={() => { setActiveTab(PLANNING) }}> <FundTwoTone /> Plan</span>
            </div>

            {loading && <Loading tip="Loading sources..." />}
            {
                (activeTab !== START) && // If not on the Start tab, show the header
                (
                    <div style={{
                        width: '100%',
                        backgroundColor: 'darkslategray',
                        color: 'white',
                        fontSize: 'small',
                        textAlign: 'right',
                    }}>
                        {userName.current ? (
                            <>{userName.current} |  My fields ({userFields.length}):
                                <Select
                                    style={{ width: 200, marginLeft: 8, backgroundColor: 'lightgray' }}
                                    size="small"
                                    placeholder="Select a field"
                                    options={userFields.map((field, idx) => ({
                                        label: field.name || `Field ${idx + 1}`,
                                        value: field.id || field.name || idx
                                    }))}
                                />
                                <a href='' style={{ marginLeft: '1em' }}>Sign out</a>
                            </>) :
                            (<> <a href=""> Sign in </a></>)
                        }
                    </div>
                )
            }
            {
                // If start is true, show the Start component
                (activeTab == START) && (
                    <Start setActiveTab={setActiveTab} setUserGuid={setUserGuid}
                        setUserName={(_userName) => { userName.current = _userName; }}
                        setUserFields={setUserFields}
                        setLoading={setLoading}
                    />
                )
            }
            {
                // else if defining fields
                (activeTab == FIELD_DEFINITION) && (
                    <FieldDefinition user_guid={user_guid} userFields={userFields} setUserFields={setUserFields}
                        soilProps={soilProps} cropProps={cropProps} setCropProps={setCropProps} model={model} />
                )
            }
            {
                (activeTab == DASHBOARD) && (
                    <Dashboard user_guid={user_guid} userFields={userFields} activeField={0} />
                )
            }
            {
                (activeTab == PLANNING) && (
                    <Planning user_guid={user_guid} userFields={userFields} activeField={0} model={model} />
                )
            }
        </div>
    );
};

export default FieldManagementSystem;