import { useEffect, useMemo, useState } from 'react';
import { Alert, Spin, Typography } from 'antd';
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Legend, Tooltip, ResponsiveContainer } from "recharts";
import { getCentroid } from "../../helpers";

const { Title } = Typography;


/*
This component is responsible for rendering the crop water use chart for a given user field.
It fetches the necessary data from the API and displays it using a line chart.
The chart includes reference ET (ETr) and crop water use (ETc) for the selected crop,
as well as historical ETc if available.
*/

const CropWaterChart = ({ userField }) => {
    const [chartData, setChartData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [hasAnyPoints, setHasAnyPoints] = useState(false);

    const centroid = useMemo(() => {
        return getCentroid(userField?.geometry);
    }, [userField]);

    useEffect(() => {
        const controller = new AbortController();

        async function fetchEtData() {
            if (!centroid) {
                setChartData([]);
                setHasAnyPoints(false);
                setError("Unable to determine the field centroid.");
                return;
            }

            const [lat, lng] = centroid;
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(endDate.getDate() - 14);

            const formatDate = (date) => date.toISOString().slice(0, 10);
            const pastURL = `https://agwater.org:5556/fms/userfield/weather/data?lat=${encodeURIComponent(lat)}&long=${encodeURIComponent(lng)}&start_date=${formatDate(startDate)}&end_date=${formatDate(endDate)}&var=ET,ETo`;
            const forecastURL = `https://agwater.org:5556/fms/userfield/weather/forecast?lat=${encodeURIComponent(lat)}&long=${encodeURIComponent(lng)}`;

            setLoading(true);
            setError("");

            const normalizeRows = (rawRows, isForecasted = false) => {
                return rawRows
                    .map((row) => {
                        const source = row?.properties ?? row;
                        const date = source.time ?? source.date ?? source.Date ?? source.datetime ?? source.timestamp;
                        const etValue = source.eto ?? source.et ?? source.etr ?? source.ET ?? source.ETo;

                        if (!date || etValue === undefined || etValue === null) {
                            return null;
                        }

                        const numericEt = Number.parseFloat(String(etValue).replace(/[^0-9.-]/g, ""));
                        if (!Number.isFinite(numericEt)) {
                            return null;
                        }

                        if (isForecasted) {
                            return {
                                Date: String(date).slice(0, 10),
                                ETPast: null,
                                ETCurrent: numericEt,
                            };
                        } else {
                            return {
                                Date: String(date).slice(0, 10),
                                ETPast: numericEt,
                                ETCurrent: null,
                            };
                        }
                    })
                    .filter(Boolean);
            };

            try {
                const [pastResponse, forecastResponse] = await Promise.all([
                    fetch(pastURL, { signal: controller.signal }),
                    fetch(forecastURL, { signal: controller.signal })
                ]);

                if (!pastResponse.ok) {
                    throw new Error(`Failed to fetch ET data: ${pastResponse.status}`);
                }

                const pastResult = await pastResponse.json();
                const pastRaw = Array.isArray(pastResult)
                    ? pastResult
                    : Array.isArray(pastResult?.data)
                        ? pastResult.data
                        : [];
                console.log("Raw past ET data:", pastRaw);
                const normalizedPast = normalizeRows(pastRaw, false);
                console.log("Normalized past ET data:", normalizedPast);

                let normalizedForecast = [];
                if (forecastResponse.ok) {
                    const forecastResult = await forecastResponse.json();
                    const forecastRaw = Array.isArray(forecastResult)
                        ? forecastResult
                        : Array.isArray(forecastResult?.data)
                            ? forecastResult.data
                            : [];
                    console.log("Raw forecast ET data:", forecastRaw);
                    normalizedForecast = normalizeRows(forecastRaw, true);
                    console.log("Normalized forecast ET data:", normalizedForecast);
                }

                // Merge past and forecast rows into one timeline so each line uses its own key.
                const dateMap = new Map();
                normalizedPast.forEach((row) => {
                    dateMap.set(row.Date, row);
                });
                normalizedForecast.forEach((row) => {
                    const existing = dateMap.get(row.Date);
                    if (existing) {
                        existing.ETCurrent = row.ETCurrent;
                    } else {
                        dateMap.set(row.Date, row);
                    }
                });

                const mergedData = Array.from(dateMap.values()).sort((a, b) => new Date(a.Date) - new Date(b.Date));
                console.log("Merged ET data:", mergedData);
                setChartData(mergedData);
                setHasAnyPoints(mergedData.some((row) => Number.isFinite(row.ETPast) || Number.isFinite(row.ETCurrent)));

            } catch (fetchError) {
                if (fetchError.name !== "AbortError") {
                    console.error("Error fetching ET data:", fetchError);
                    setChartData([]);
                    setHasAnyPoints(false);
                    setError("Unable to load ET data for this field.");
                }
            } finally {
                setLoading(false);
            }
        }

        fetchEtData();

        return () => controller.abort();
    }, [centroid]);

    return (
        <div style={{ width: '100%', backgroundColor: '#fefefe' }}>
            <Title level={4} style={{ color: 'black', textAlign: 'center' }}>
                ET - Past 14 Days & Forecast
            </Title>
            {error ? <Alert type="warning" showIcon message={error} style={{ marginBottom: 12 }} /> : null}
            {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem 0' }}>
                    <Spin tip="Loading ET data" />
                </div>
            ) : !hasAnyPoints ? (
                <Alert
                    type="info"
                    showIcon
                    message="No ET points available for the selected range."
                    style={{ marginBottom: 12 }}
                />
            ) : (
                <ResponsiveContainer width="99%" minWidth={320} height={360} minHeight={320}>
                    <LineChart
                        data={chartData}
                        margin={{
                            top: 5,
                            right: 45,
                            left: 20,
                            bottom: 50,
                        }}
                    >
                        <Line
                            key='ETPast'
                            name='ET (Past)'
                            type="monotone"
                            dataKey='ETPast'
                            connectNulls={true}
                            unit=' in/day'
                            stroke={"#202020"}
                            dot={{ r: 2 }}
                        />
                        <Line
                            key='ETCurrent'
                            name='ET (Current)'
                            type="monotone"
                            dataKey='ETCurrent'
                            connectNulls={true}
                            unit=' in/day'
                            stroke={"#0099FF"}
                            strokeDasharray="5 5"
                            dot={{ r: 2 }}
                        />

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
    );
};

export default CropWaterChart;