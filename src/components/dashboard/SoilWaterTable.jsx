import { useState, useEffect } from 'react'; // <-- add useEffect

import { Divider, Collapse, Typography, Table} from 'antd';

import { LineChart, Line, CartesianGrid, XAxis, YAxis, Legend, Tooltip, ResponsiveContainer } from "recharts";

const { Title } = Typography;

const SoilWaterTable = ({ user_guid, userField }) => {

    //const [currentField, setCurrentField] = useState(null);
    const [fieldData, setFieldData] = useState({});  // key=data col, value=aray of time series data
    const [loading, setLoading] = useState(false);


    // Fetch field data from agwater.org:5556/fms/userField/data
    async function fetchFieldData(field) {  // field is a "field" object from userFields
        if (!field.properties.id) {
            throw new Error("Invalid field object");
        }

        const fid = field.properties.id || field.id;
        const station_id = field.properties.station_id || "crvo"; // Default station ID if not provided
        const soil_name = field.properties.soil_name || "loam"; // Default soil name if not provided
        const startDate = field.properties.emergence_date || "2025-01-01"; // Default start date if not provided
        const endDate = field.properties.harvest_date || new Date().toISOString().split('T')[0]; // Default to today if not provided

        const url = `https://agwater.org:5556/fms/userField/data?fid=${fid}&station_id=${station_id}&soil_name=${soil_name}&startDate=${startDate}&endDate=${endDate}`;
        try {
            const response = await fetch(url, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "X-API-Key": "fms-web-app"
                }
            });
            if (!response.ok) {
                throw new Error(`Error fetching data: ${response.statusText}`);
            }
            const data = await response.json();
            setFieldData(data.field_data);
            return data.field_data; // filledData;
        } catch (err) {
            console.error("Failed to fetch field data:", err);  
            return null;
        }
    }

    // Fetch field data for all userFields on load or when userFields changes
    useEffect(() => {
        setLoading(true);

        fetchFieldData(userField);

        setLoading(false);
    }, [userField]);


    if (!fieldData || Object.keys(fieldData).length == 0) {
        console.warn(`No field data found for field ID ${userField.properties.field_id}`);
        return (<> <span>No Data found for Field: {userField.properties.field_name}</span></>);
    }

    return (
        <>
            <Table
                size="small"
                dataSource={fieldData}
                rowKey={(record, idx) => record.date || idx}
                pagination={{ pageSize: 14 }}
                scroll={{ y: 55 * 5 }}
                bordered
                style={{ width: '100%', height: '640px', overflowY: 'auto', margin: 0, padding: 0 }}
                columns={[
                        {
                            title: 'Date',
                            dataIndex: 'date',
                            key: 'date',
                        },
                        {
                            title: 'Precip (in)',
                            dataIndex: 'precip_in_day',
                            key: 'Precip',
                            editable: true,
                            render: (value, record, idx) => (
                                <input
                                    type="number"
                                    step="0.01"
                                    value={value}
                                    style={{ width: 80 }}
                                    onChange={e => {
                                        //const newData = [...chartData];
                                        //newData[idx] = { ...newData[idx], Precip: parseFloat(e.target.value) };
                                        //setChartData(newData);
                                    }}
                                />
                            ),
                        },
                        {
                            title: 'Irrigation (in)',
                            dataIndex: 'irrig_in_day',
                            key: 'Irrigation',
                            editable: true,
                            render: (value, record, idx) => (
                                <input
                                    type="number"
                                    step="0.01"
                                    value={value}
                                    style={{ width: 80 }}
                                    onChange={e => {
                                        //const newData = [...chartData];
                                        //newData[idx] = { ...newData[idx], Irrigation: parseFloat(e.target.value) };
                                        //setChartData(newData);
                                    }}
                                />
                            ),
                        },
                        {
                            title: 'Estimated Available Water (%)',
                            dataIndex: 'soil_moisture',
                            key: 'AvailableWater',
                            editable: true,
                            render: (value, record, idx) => (
                                <input
                                    type="number"
                                    step="1"
                                    min="0"
                                    max="100"
                                    value={value}
                                    style={{ width: 80 }}
                                    onChange={e => {
                                        //const newData = [...chartData];
                                        //newData[idx] = { ...newData[idx], AvailableWater: parseFloat(e.target.value) };
                                        //setChartData(newData);
                                    }}
                                />
                            )
                        }
                    ]}
            />
        </>
    );
};

export default SoilWaterTable;