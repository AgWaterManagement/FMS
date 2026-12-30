
import { useState, useEffect } from 'react';
import { Button, Input, Checkbox, Collapse, Row, Col, Space, Typography, Form, message } from 'antd';

import SimulationChart from '../common/SimulationChart';

const { Title, Text, Paragraph } = Typography;

//------------------------------------------------------------
// FieldPlan component is responsible for running the simulation 
// and displaying the results for each user field. 
// It includes a collapsible panel for each field, 
// with nested panels for setup, crop water use chart, 
// and soil water chart. The simulation results are 
// fetched from the backend API and displayed in the respective charts.
//------------------------------------------------------------

const FieldPlan = ({ user_guid, userFields, activeField, model }) => {

    const [simResultsData, setSimResultsData] = useState(null);
    const [statusMsg, setStatusMsg] = useState("Click 'Run Model' to simulate crop water use and soil water content for your fields.");
    const [simulationStatus, setSimulationStatus] = useState('prerun');
    const [showMoreCharts, setShowMoreCharts] = useState(false);

    //useEffect(() => {
    //    // Reset simulation results when userFields change
    //    setSimResultsData(null);
    //    setStatusMsg("Click 'Run Model' to simulate crop water use and soil water content for your fields.");
    //}, []);

    const collectInputs = (field) => {
        // Collect input data for the simulation based on the field properties
        // fetch weather data for the field's location and date range, and prepare the input data for the simulation
        const current_date = new Date().toISOString().slice(0, 10); // current date in YYYY-MM-DD format
        /*a 'userField' object has the following properties:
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
    irrigation_strategy: string
    management_allowable_depletion: real
    planting_date: dayjs object   //      string 'YYYY-MM-DD'
    emergence_date: dayjs object  //      string 'YYYY-MM-DD'
    maturity_date: dayjs object   //      string 'YYYY-MM-DD'
    end_of_growing_season_date: dayjs object  //      string 'YYYY-MM-DD'
    soil_layers: json array of soil layers with properties
        
    model_parameters: json object of model parameters
    geometry: POLYGON geometry object with properties*/
        try {
            const inputData = {
                model: model || "fao56",
                parameters: {
                    station: field.agrimet_station, // Weather station ID
                    rfcrp: 'S',   // Set the reference crop (short/tall) for the simulation. 'S' for short, 'T' for tall.
                    z: 361.000,   // WRONG!!! Weather station elevation (z) (m)
                    lat: 33.0690, // Weather station latitude (deg)
                    wndht: 3.00000, // Wind speed measurement height (m)

                    // core simulation parameters
                    start_date: field.planting_date.toISOString().slice(0, 10),  // Simulation start date in datetime format
                    end_date: current_date,  // Simulation end date in datetime format
                    //par : pyfao56 Parameters class  // Provides the parameter data for simulations
                    //wth : pyfao56 Weather class  // Provides the weather data for simulations
                    //irr : pyfao56 Irrigation class, optiona Provides the irrigation data for simulations(default = None)
                    //sol : pyfao56 SoilProfile class, optional Provides data for modeling with stratified soil layers (default = None)
                    //autoirr : pyfao56 AutoIrrigate class, optional Provides data for automatic irrigation scheduling (default = None)
                    //upd : pyfao56 Update class, optional Provides data and methods for state variable updating (default = None)
                    roff: false, // boolean, optional If True, computes surface runoff following ASCE (2016) (default = False)
                    cons_p: false, // boolean, optional If False, p follows FAO-56; if True, p is constant (=pbase) (default = False)
                    aq_Ks: false, //boolean, optional If False, Ks follows FAO-56; if True, Ks via AquaCrop equation (default = False)
                    K_adj: false, // boolean, optional If True, Kcmmid, Kcmend, Kcbmid, and Kcbend are adjusted for weather following FAO-56 Eqs. 62, 65, and 70 (default = False)

                    Kcmini: field?.model_parameters?.fao56?.Kcmini || 0.2400, // Kc Initial (FAO-56 Table 12)
                    Kcbini: field?.model_parameters?.fao56?.Kcbini || 0.1500, // Kcb Initial (FAO-56 Table 17)
                    kcmmid: field?.model_parameters?.fao56?.kcmmid || 0.9700, // Kc Mid (FAO-56 Table 12)
                    Kcmend: field?.model_parameters?.fao56?.Kcmend || 0.5500, // Kc End (FAO-56 Table 12)
                    Kcbmid: field?.model_parameters?.fao56?.Kcbmid || 0.9600, // Kcb Mid (FAO-56 Table 17)
                    Kcbend: field?.model_parameters?.fao56?.Kcbend || 0.5000, // Kcb End (FAO-56 Table 17)
                    Lini: field?.model_parameters?.fao56?.Lini || 30, // Length Stage Initial (days) (FAO-56 Table 11)
                    Ldev: field?.model_parameters?.fao56?.Ldev || 40, // Length Stage Development (days) (FAO-56 Table 11)
                    Lmid: field?.model_parameters?.fao56?.Lmid || 50, // Length Stage Mid (days) (FAO-56 Table 11)
                    Lend: field?.model_parameters?.fao56?.Lend || 50, // Length Stage End (days) (FAO-56 Table 11)
                    hini: field?.model_parameters?.fao56?.hini || 0.0500, // Plant Height Initial (m)
                    hmax: field?.model_parameters?.fao56?.hmax || 2.0000, // Plant Height Maximum (m) (FAO-56 Table 12)
                    thetaFC: field?.model_parameters?.fao56?.thetaFC || 0.2070, // Vol. Soil Water Content, Field Capacity (cm3/cm3) (Ignored if SoilProfile included)
                    thetaWP: field?.model_parameters?.fao56?.thetaWP || 0.1035, // Vol. Soil Water Content, Wilting Point (cm3/cm3) (Ignored if SoilProfile included)
                    theta0: field?.model_parameters?.fao56?.theta0 || 0.2070, // Vol. Soil Water Content, Initial (cm3/cm3) (Ignored if SoilProfile included)
                    Zrini: field?.model_parameters?.fao56?.Zrini || 0.2000, // Rooting Depth Initial (m)
                    Zrmax: field?.model_parameters?.fao56?.Zrmax || 1.0500, // Rooting Depth Maximum (m) (FAO-56 Table 22)
                    pbase: field?.model_parameters?.fao56?.pbase || 0.5000, // Depletion Fraction (p) (FAO-56 Table 22)
                    Ze: field?.model_parameters?.fao56?.Ze || 0.0773, // Depth of surface evaporation layer (m) (FAO-56 Table 19 and Page 144)
                    REW: field?.model_parameters?.fao56?.REW || 8.0000, // Total depth Stage 1 evaporation (mm) (FAO-56 Table 19)

                    // ??CN:  1, //Curve Number for AWC II (ASCE (2016), Table 14-3, p452)
                    // weather data for simulation is based on station ID and date range, which will be fetched from the backend API.
                    // soil layers come from the field object
                    soil_layers: field.soil_layers?.map((layer) => ({
                        // Soil profile data for the simulation (if available)
                        // This can include properties like soil layers, field capacity, wilting point, etc.
                        ...layer
                    })),
                    updates: [
                        // State variable updates for the simulation (if needed)
                        //date: scheduled date
                        //Kc:  Crop coefficient (Kc) or null
                        //Kcb:  Basal crop coefficient (Kcb) or null
                        //h:  Plant height (h, m)  or null
                        //fc:  Crop cover (fc, m) or null
                    ],
                }
            };
            return inputData;
        } catch (err) {
            console.error("Error collecting inputs for simulation:", err);
            message.error("Error collecting inputs for simulation. Please check the field data.");
            return null;
        }
    };

    const runSimulation = async (field) => {
        // generate simulation data based on the form values and send it to the backend API
        const inputData = collectInputs(field);
        try {
            const response = await fetch("https://agwater.org:5556/fms/runSimulation", {
                method: "POST",
                headers: {
                    "X-API-Key": "fms-web-app",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(inputData),
            });
            if (!response.ok) throw new Error("Simulation failed");

            const result = await response.json();
            console.log("Simulation result:", result);
            setSimResultsData(result.results_data); // Update state with the simulation result

            setSimulationStatus('complete');
            message.success(result.message);
            setStatusMsg("Simulation completed successfully.");
        } catch (err) {
            setSimulationStatus('prerun');
            message.error(err.message || "Simulation failed");
        }
    };

    return (<>

        <Collapse
            accordion
            items={userFields.map((field) => ({
                key: field.id,
                label: `Field: ${field.field_name}`,
                children: (
                    <>
                        <Row>
                            <Col sm={24} md={12}>
                                <SimulationChart
                                    title="Crop Characteristics"
                                    simResultsData={simResultsData}
                                    fields={["h"]}
                                    yAxisUnits="meters"
                                />
                            </Col>
                            <Col sm={24} md={12}>
                                <SimulationChart
                                    title="Crop Water Use"
                                    simResultsData={simResultsData}
                                    fields={["ETa", "Irrig", "Rain"]}
                                    yAxisUnits="mm"
                                />
                            </Col>
                            <Col sm={24} md={12}>
                                <SimulationChart
                                    title="Soil Water Status"
                                    simResultsData={simResultsData}
                                    fields={["RAW"]}
                                    yAxisUnits="mm"
                                />
                            </Col>
                            <Col sm={24} md={12}>
                                <SimulationChart
                                    title="Weather"
                                    simResultsData={simResultsData}
                                    fields={["Rain"]}
                                    yAxisUnits="mm"
                                />
                            </Col>
                        </Row>
                        <Row>
                            <Col span={24}>
                                <>
                                <div style={{margin:8}}>
                                    <Space>
                                    <Button type="primary" onClick={() => setShowMoreCharts(!showMoreCharts)} disabled={simulationStatus !== 'complete'}>
                                        {showMoreCharts ? 'Hide' : 'More'} Charts
                                    </Button>
                                        <Button type="primary" onClick={() => { }} disabled={simulationStatus !== 'complete'}>
                                            Download Data
                                        </Button>
                                    </Space>
                                </div>
                                { showMoreCharts && (
                                    <Collapse
                                        items={[
                                            {
                                                key: 'crop_status',
                                                label: 'Crop Status',
                                                children: (
                                                    <SimulationChart
                                                        simResultsData={simResultsData}
                                                        chartType="crop"
                                                    />
                                                )
                                            },
                                            {
                                                key: 'soil_status',
                                                label: 'Soil Status',
                                                children: (
                                                    <SimulationChart
                                                        simResultsData={simResultsData}
                                                        chartType="soil"
                                                    />
                                                )
                                            },
                                            {
                                                key: 'env_status',
                                                label: 'Environment',
                                                children: (
                                                    <SimulationChart
                                                        simResultsData={simResultsData}
                                                        chartType="env"
                                                    />
                                                )
                                            }
                                        ]}
                                        style={{ marginBottom: '1em' }}
                                    />
                                )}
                                </>
                            </Col>
                        </Row>

                        <Paragraph>
                            <Text>{statusMsg}</Text>
                        </Paragraph>
                    </>
                ),
                extra: <Button type="primary" onClick={() => { runSimulation(field); return false; }}>Run Simulation</Button>

            }))}
            style={{ width: '100%', marginTop: '1em' }}
        />
    </>
    )
};



const Dashboard = ({ user_guid, userFields, activeField, model }) => {
    //const [form] = Form.useForm();

    return (

        <div>
            <Title level={3}>Field Dashboard - Crop Simulator</Title>
            {userFields && userFields.length > 0 && (
                <FieldPlan user_guid={user_guid} userFields={userFields} activeField={activeField} model={model} />
            )}
        </div>
    )
};

export default Dashboard;