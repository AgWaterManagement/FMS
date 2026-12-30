import { useState, useEffect } from 'react';
import { Alert, Select, Typography } from 'antd';
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Legend, Tooltip, ResponsiveContainer } from "recharts";
//import { getCentroid } from "../../helpers";

/*
This component is responsible for rendering the crop water use chart for a given user field.
It fetches the necessary data from the API and displays it using a line chart.
The chart includes reference ET (ETr) and crop water use (ETc) for the selected crop,
as well as historical ETc if available.

chartType: 'crop', 'soil', 'custom'   - custom implies defining the 'fields' 

*/

const SimulationChart = ({ simResultsData, chartType = 'custom', fields = null, yAxisUnits = null, title='Simulation Results' }) => {

    const [chartData, setChartData] = useState([]);
    const [selectedColumns, setSelectedColumns] = useState([]);

    const lineColorMap = {
        ETa: '#c400c1',
        Irrig: '#00bec4',
        Rain: '#2041e7',
        ETref: '#202020',
        Kcm: '#0099FF',
        ETcm: '#2E7D32',
        tKcb: '#C46A00',
        Kcb: '#0099FF',
        ETcb: '#202020',
        h: '#C46A00',
        Kcmax: '#0099FF',
        ETmax: '#2E7D32',
        fc: '#C46A00',
        fw: '#0099FF',
        few: '#2E7D32',
        De: '#C46A00',
        Kr: '#C46A00',
        Ke: '#C46A00',
        Kc: '#C46A00',
        ETc:'#C46A00',
        TAW:'#C46A00',
        TAWrmax:'#C46A00',
        TAWb: '#C46A00',
        Zr: '#C46A00',
        p: '#C46A00',
        RAW: '#C46A00',
        Ks: '#C46A00',
        Ka: '#C46A00',
        T: '#C46A00',
        DP: '#C46A00',
        Dinc: '#C46A00',
        Dr: '#C46A00',
        fDr: '#C46A00',
        Db: '#C46A00',
        fDb: '#C46A00',
        Ksend: '#C46A00',
        IrrLoss: '#C46A00',
        Runoff: '#C46A00',
        default: '#7B61FF',
    };


    useEffect(() => {
        if (fields) {
            _setSelectedColumns(fields);
            return;
        }
    }, []);

    //const centroid = useMemo(() => {
    //    return getCentroid(userField?.geometry);
    //}, [userField]);


    const simOptions = () => {
        if (!simResultsData) {
            return [];
        }

        let items = [];
        for (const [col, value] of Object.entries(simResultsData.output_column_defs)) {
            if (col === 'Date' || col === 'DOY' || col === 'DOW' || col === 'Year')
                continue;

            if (chartType !== 'custom' && value && value.categories.includes(chartType))
                items.push({ label: value["label"], value: col });

            if (chartType === 'custom' && fields && fields.includes(col)) {
                items.push({ label: value["label"], value: col });
            }
        }
        return items;
    };

    //    useEffect(() => {
    //        if (!simResultsData) {
    //            setChartData([]);
    //            setSelectedColumns([]);
    //            return;
    //        }
    //        // If there are simulation results, set the chart data to the first column by default
    //        //const firstColumn = Object.keys(simResultsData.results_data.output_column_defs)[0];
    //        //setSelectedColumns([firstColumn]);
    //
    //    }, [simResultsData]);

    const _setSelectedColumns = (values) => {
        setSelectedColumns(values);

        // updated chart data to include the selected simulation columns
        // get date and value for the selected columns from simResultsData.output_data
        if (!simResultsData) {
            return;
        }

        // build up chart data
        const output_data = simResultsData.output_data;  // this is a list of objects with keys as column names and values as the data
        const _chartData = [];

        for (const row of output_data) {
            _chartData.push({
                Date: row['Date'],
                ...values.reduce((acc, col) => {
                    acc[col] = row[col] || null;
                    return acc;
                }, {})
            });
        }

        setChartData(_chartData);
        setSelectedColumns(values);
    };

    return (
        <div style={{ width: '100%', backgroundColor: '#060606'}}>
            <>
                <Typography.Title level={5} style={{ textAlign: 'center' }}>
                    {title}
                </Typography.Title>
                <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'center' }}>
                    <Select
                        mode="multiple"
                        allowClear
                        style={{ width: '90%' }}
                        placeholder="Select data to plot"
                        value={selectedColumns || undefined}
                        onChange={_setSelectedColumns}
                        options={simOptions()}
                    />
                </div>


                <div>
                    {chartData.length === 0 ? (
                        <Alert
                            type="info"
                            message="No data available for the selected simulation column."
                        />
                    ) : (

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
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="Date" type="category" allowDuplicatedCategory={false} name='Date'
                                       style={{ stroke: 'white', fontWeight: 'normal' }} height={50} />

                                {yAxisUnits === null && selectedColumns.map((col, index) => (
                                    <YAxis
                                        domain={['auto', 'auto']}
                                        style={{ stroke: 'white', fontWeight: 'normal' }} height={50} 
                                        label={{
                                            id: col + '_axis',
                                            key: col + '_axis',
                                            value: simResultsData.output_column_defs[col].label + ' - ' + simResultsData.output_column_defs[col].units,
                                            style: { textAnchor: 'middle', color: 'white' },
                                            angle: -90,
                                            orientation: index % 2 === 0 ? 'left' : 'right',
                                            unit: simResultsData.output_column_defs[col].units,
                                            width: 'auto'
                                        }}
                                    />
                                ))}

                                {yAxisUnits !== null &&
                                    <YAxis
                                        domain={['auto', 'auto']}
                                       style={{ stroke: 'white', fontWeight: 'normal' }} height={50} 
                                         label={{
                                            id: 'yAxis',
                                            key: 'yAxis',
                                            value: yAxisUnits,
                                            style: { textAnchor: 'middle', stroke: 'white', strokeWidth: 'normal' },
                                            angle: -90,
                                            orientation: 'left',
                                            width: 'auto'
                                        }}
                                    />
                                }


                                {selectedColumns.map((col) => (
                                    <Line
                                        key={col}
                                        name={col}
                                        yAxisId={col + '_axis'}
                                        type="monotone"
                                        dataKey={col}
                                        connectNulls={true}
                                        stroke={lineColorMap[col] ?? lineColorMap.default}
                                        dot={{ r: 2 }}
                                    />
                                ))}

                                <Tooltip formatter={(value) => (Number.isFinite(Number(value)) ? Number(value).toFixed(2) : value)} />
                                <Legend />
                            </LineChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </>
        </div>
    );
};

export default SimulationChart;