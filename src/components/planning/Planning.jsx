
import { useEffect, useState } from 'react';

import { Typography, Collapse } from 'antd';

const { Title } = Typography;

import CropWaterChart from './CropWaterChart';
import SoilWaterChart from './SoilWaterChart';


/*----------------------------------------------------------------------------
Basic ideas expressed in the code below:
1) The Dashboard component fetches and displays data for each user field, including crop water use and soil water charts.
2) It uses the useEffect hook to fetch data when the component mounts or when user_guid or userFields change.
3) The fetched data is stored in the fieldData state, which maps each field_id to its corresponding data.
4) The component renders a collapsible panel for each field, containing nested collapsible panels for crop water and soil water charts.
5) Error handling is included to log any issues during data fetching.

The dashboard displays the current conditions for each field, allowing users to view detailed information about crop water use
and soil water content over time.  It does so by running simulation of field conditions from the emergence date of the crop
to the current date, as well as the future.   it uses the following to run a simulation:

The data is fetched from a backend API that provides the necessary information based on user_guid, field_id, crop type, and date range. 



------------------------------------------------------------------------------*/

const Dashboard = ({ user_guid, userFields, activeField }) => {
    const [fieldData, setFieldData] = useState({});

    useEffect(() => {
        // Fetch data for each field from emergence date to today
        async function fetchFieldData() {
            if (!userFields || userFields.length === 0) return;

            const today = new Date().toISOString().slice(0, 10);
            const requests = userFields.map(async (field) => {
                const emergenceDate = field.properties.emergence_date;
                const field_id = field.properties.field_id;
                const crop = field.properties.current_crop;

                // Construct API URL
                const url = `https://agwater.org:5556/fms/userField/data?user_guid=${user_guid}&field_id=${field_id}&crop=${crop}&start_date=${emergenceDate}&end_date=${today}`;

                try {
                    const response = await fetch(url, {
                        headers: { "X-API-Key": "fms-web-app" }
                    });
                    if (!response.ok) throw new Error(`Failed to fetch data for field ${field_id}`);
                    const data = await response.json();
                    return { field_id, data };
                } catch (error) {
                    console.error(error);
                    return { field_id, data: null };
                }
            });

            const results = await Promise.all(requests);
            // Map field_id to its data
            const dataMap = {};
            results.forEach(({ field_id, data }) => {
                dataMap[field_id] = data;
            });
            setFieldData(dataMap);
        }

        fetchFieldData();
    }, [user_guid, userFields]);

    return (
        <div>
            <Title level={3}>Current Conditions Dashboard</Title>
            {userFields && userFields.length > 0 && (
                <Collapse
                    accordion
                    items={userFields.map((field) => ({
                        key: field.properties.field_id,
                        label: `Field: ${field.properties.field_name}`,
                        children: (
                            <>
                                <Collapse
                                    items={[
                                        {
                                            key: 'crop_water_chart',
                                            label: 'Crop Water Use',
                                            children: (
                                                <CropWaterChart
                                                    user_guid={user_guid}
                                                    userField={field}
                                                    fieldData={fieldData[field.properties.field_id]}
                                                />
                                            )
                                        },
                                        {
                                            key: 'soil_water_chart',
                                            label: 'Soil Water Chart',
                                            children: (
                                                <SoilWaterChart
                                                    user_guid={user_guid}
                                                    userField={field}
                                                    fieldData={fieldData[field.properties.field_id]}
                                                />
                                            )
                                        }
                                    ]}
                                    style={{ marginBottom: '1em' }}
                                />
                            </>
                        )
                    }))}
                    style={{ width: '100%', marginTop: '1em' }}
                />
            )}
        </div>
    );
};

export default Dashboard;
