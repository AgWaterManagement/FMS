import { useEffect, useMemo, useState } from 'react';
import { Alert, Select, Typography } from 'antd';
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Legend, Tooltip, ResponsiveContainer } from "recharts";
//import { getCentroid } from "../../helpers";

const { Title } = Typography;


/*
This component is responsible for rendering the crop water use chart for a given user field.
It fetches the necessary data from the API and displays it using a line chart.
The chart includes reference ET (ETr) and crop water use (ETc) for the selected crop,
as well as historical ETc if available.
*/
                                                
const CropWaterSimulationChart = ({ userField, simResultsData }) => {

    const [chartData, setChartData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [selectedSimColumn, setSelectedSimColumn] = useState("");

    //const centroid = useMemo(() => {
    //    return getCentroid(userField?.geometry);
    //}, [userField]);


    const simOptions = () => {
        if (!simResultsData) {
            return [];
        }

        let items = [];
        for (const [col, value] of Object.entries(simResultsData.results_data.output_column_defs)) {
            if ( col === 'Date' || col === 'DOY' || col === 'DOW' || col === 'Year' )
                 continue;

            if (value && value[1].includes('crop') )
                items.push({ label: value[0] + " (" + col + ")", value: col });
        }
        return items;
    };

    useEffect(() => {
        if (!simResultsData) {
            setChartData([]);
            setSelectedSimColumn("");
            return;
        }
        // If there are simulation results, set the chart data to the first column by default
        const firstColumn = Object.keys(simResultsData.results_data.output_column_defs)[0];
        setSelectedSimColumn(firstColumn);

    }, [simResultsData]);

    const _setSelectedSimColumn = (value) => {
        setSelectedSimColumn(value);

        // updated chart data to include the selected simulation column
        // get date and value for the selected column from simResultsData.output_data
        if (!simResultsData) {
            return;
        }

        // get year column name from simResultsData.output_data
        const output_data = simResultsData.results_data.output_data;  // this is a list of objects with keys as column names and values as the data

        const _chartData = [];

        for (const row of output_data) {
            _chartData.push({
                Date: row['Date'],
                [value]: row[value] || null
            });
        }

        setChartData(_chartData);
        setSelectedSimColumn(value);
    };

    return (
        <div style={{ width: '100%', backgroundColor: '#fefefe' }}>
            {error ? <Alert type="warning" showIcon message={error} style={{ marginBottom: 12 }} /> : null}
            {loading ? (
                <span>Loading Data</span>
            ) : (
            <>
                <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'center' }}>
                    <Select
                        style={{ width: '100%', maxWidth: 360 }}
                        placeholder="Select a simulation column"
                        value={selectedSimColumn || undefined}
                        onChange={_setSelectedSimColumn}
                        options={simOptions()}
                    />
                </div>


                <div>
                    {chartData.length === 0 ? (
                        <Alert
                            type="info"
                            message="No data available for the selected simulation column."
                        />
                    ) :  (

                    <ResponsiveContainer width="99%" minWidth={320} height={360}>
                        <LineChart
                            data={chartData}
                            margin={{
                                top: 5,
                                right: 45,
                                left: 20,
                                bottom: 20,
                            }}
                        >
                            {selectedSimColumn ? (
                                <Line
                                    key={selectedSimColumn}
                                    name={selectedSimColumn}
                                    type="monotone"
                                    dataKey={selectedSimColumn}
                                    connectNulls={true}
                                    stroke="#C46A00"
                                    dot={{ r: 2 }}
                                />
                            ) : null}

                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="Date" type="category" allowDuplicatedCategory={false} name='Days' />
                            <YAxis
                                domain={['auto', 'auto']}
                                label={{
                                    value: `ET - in/day`,
                                    style: { textAnchor: 'middle' },
                                    angle: -90,
                                    position: 'left',
                                    offset: 0,
                                }}
                            />
                            <Tooltip formatter={(value) => (Number.isFinite(Number(value)) ? Number(value).toFixed(2) : value)} />
                            <Legend />
                        </LineChart>
                    </ResponsiveContainer>
                    )}
                </div>
            </>
            )}
        </div>
    );
};

export default CropWaterSimulationChart;