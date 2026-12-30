import { useState, useEffect } from 'react';


import { Select, Table, Button, Input, InputNumber, message } from 'antd';
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceDot } from 'recharts';

//import { secrets } from "../secrets";


const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        return (
            <div style={{ backgroundColor: '#000', border: '1px solid #fff', padding: '8px' }}>
                <p style={{ color: '#fff', margin: 0 }}>
                    {`Crop Coefficient: ${payload[0].value.toFixed(2)}`}
                </p>
            </div>
        );
    }
    return null;
};

// Show a crop coefficient charts, and optionally a corresponding table, 
// for a specied set of crop coefficients and growth stages
// cropCoefficients: an object where keys are percent growth stages and values are crop coefficients (Kc)

const CropCoefficientsChart = ({cropCoefficientData, showTable=false}) => {
    const [showCoefficientTable, setShowCoefficientTable] = useState(false); // State to toggle coefficient table
    const [editableCoeffData, setEditableCoeffData] = useState([]);

    console.log("CropCoefficientsChart: cropCoefficientData=", cropCoefficientData);

    //const getCoefficientsData = (crop) => {
    //    if (!crop || !crop.agrimet || !crop.agrimet.crop_coefficients || !Array.isArray(crop.agrimet.crop_coefficients)) return [];
//
//
    //    let data = crop.agrimet.crop_coefficients.map((value, index) => ({
    //        growth_stage_indicator: crop.agrimet.growth_stage_indicators_list ? crop.agrimet.growth_stage_indicators_list[index] : "",
    //        pctGrowth: index * 10,
    //        kc: Number(value),
    //    }));
//
    //    data.unshift({ pctGrowth: -5, kc: null });
    //    data.push({ pctGrowth: 105, kc: null });
    //    return data;
    //};

    /*
    // <Select> Crop Options
    const selectCropOptions = [];
    // iterate through stationCropData array and create options
    if (stationCropData && stationCropData.length > 0) {
        let index = 0;
        for (const crop of stationCropData) {
            selectCropOptions.push({
                key: crop.code + '_' + index,
                value: crop.code,
                label: crop.name
            })
            index += 1;
        }
    }
    */

    useEffect(() => {
        //const cropCodes = Object.keys(cropCoefficients || {});
        //const selectedCode = cropCoefficients?.[selectedCoefficientCrop] ? selectedCoefficientCrop : cropCodes[0];
        //const selectedCrop = selectedCode ? cropCoefficients?.[selectedCode] : null;
        //const nextData = selectedCrop ? getCoefficientsData(selectedCrop) : [];

        setEditableCoeffData(cropCoefficientData ? cropCoefficientData: []);
    }, [cropCoefficientData]);



    // no cropInfo data available?  Indicate so and return
    if (!cropCoefficientData || !Array.isArray(cropCoefficientData) || cropCoefficientData.length === 0) {
        return (<span>No crop coefficient data available</span>);
    }

    // Get the crop codes and create options for the Select component for selecting a crop to display its crop coefficients
    ////const cropCodes = Object.keys(cropCoefficients);
    ////const cropOptions = cropCodes.map((code) => {
    ////    const crop = cropCoefficients[code];
    ////    return {
    ////        value: code,
    ////        label: crop.name ? `${crop.name} (${code})` : code
    ////    };
    ////});

    ////const selectedCode = selectedCoefficientCrop !== null ? selectedCoefficientCrop : cropCodes[0];
    ////const selectedCrop = cropCoefficients[selectedCode];
    ///const baseCoeffData = selectedCrop ? getCoefficientsData(selectedCrop) : [];

    const updateCoeffRow = (rowIndex, key, value) => {
        setEditableCoeffData((prev) => prev.map((row, index) => {
            if (index !== rowIndex) {
                return row;
            }

            return {
                ...row,
                [key]: value,
            };
        }));
    };

    const isMobile = (typeof navigator !== 'undefined') && /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    //const tickStep = isMobile ? 25 : 10;

    //const chartTicks = editableCoeffData.slice(1, -1).map((d) => d.gsiFraction*100).filter((v) => (v % tickStep) === 0);
    const hasUnsavedChanges = JSON.stringify(editableCoeffData) !== JSON.stringify(cropCoefficientData?.cropCoefficients);

    const saveCoefficientChanges = () => {
    //    if (!selectedCode || !cropCoefficients[selectedCode]) {
    //        message.error('No selected crop to save.');
    //        return;
    //    }
//
    //    const rows = editableCoeffData.slice(1, -1);
    //    const updatedCropCoefficients = rows.map((row) => {
    //        const numericKc = Number(row.kc);
    //        return Number.isFinite(numericKc) ? numericKc : null;
    //    });
//
    //    const updatedGrowthStageIndicators = {};
    //    rows.forEach((row) => {
    //        const indicator = (row.growth_stage_indicator || '').trim();
    //        if (indicator) {
    //            updatedGrowthStageIndicators[row.pctGrowth] = indicator;
    //        }
    //    });
//
    //    setCropCoefficients((prev) => ({
    //        ...prev,
    //        [selectedCode]: {
    //            ...prev[selectedCode],
    //            crop_coefficients: updatedCropCoefficients,
    //            growth_stage_indicators: updatedGrowthStageIndicators,
    //            growth_stage_indicators_list: rows.map((row) => row.growth_stage_indicator || null),
    //        },
    //    }));

        message.success('Crop coefficient changes saved.');
    };

    return (
        <>
            {cropCoefficientData && (
                <div>
                    <div style={{ height: 240, width: '100%' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={editableCoeffData}
                                margin={{ top: 10, right: 24, left: 8, bottom: 8 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="gsiFraction"
                                domain={[-0.07, 1.07]} type="number"
                                ticks={[0, 0.25, 0.5, 0.75, 1]}
                                stroke="yellow" style={{ fontWeight: 'normal' }} height={50} 
                                label={{ stroke: 'white', value: 'Fraction of Growing Season', position: 'insideBottom', }} />
                                <YAxis stroke="yellow" domain={[0, 1.25]} ticks={[0, 0.25, 0.5, 0.75, 1, 1.25]} />
                                <Tooltip content={<CustomTooltip />} />
                                <Line type="monotone" dataKey="kc" name="Crop Coefficient (Kc)" stroke="#ff7a00" strokeWidth={2} />
                                {editableCoeffData && editableCoeffData.filter(d => d.gsiLabel).map((d, idx) => (
                                    <ReferenceDot
                                        key={`gsi_${idx}`}
                                        x={d.gsiFraction}
                                        y={d.kc}
                                        r={9}
                                        stroke="#ff7a00"
                                        fill="yellow"
                                        label={{ position: 'bottom', value: d.gsiLabel, fill: '#fff', fontSize: '12pt' }}
                                    />
                                ))}
                            </LineChart>
                        </ResponsiveContainer>
                    </div>

                    <div style={{ marginTop: '24px' }}>
                        {showTable && (
                            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                                <Button
                                    type="primary"
                                    onClick={() => setShowCoefficientTable(!showCoefficientTable)}
                                >
                                    {showCoefficientTable ? 'Hide' : 'Show/Edit'} Crop Coefficient Table
                                </Button>
                                <Button
                                    type="default"
                                    onClick={saveCoefficientChanges}
                                    disabled={!hasUnsavedChanges}
                                >
                                    Save
                                </Button>
                            </div>
                        )}
                        {showCoefficientTable && (
                            <Table
                                rowKey="pctGrowth"
                                dataSource={editableCoeffData.slice(1, -1)} // Exclude the first and last entries which are for -5% and 105% growth stages
                                columns={[
                                    {
                                        title: 'Growth Stage (%)',
                                        dataIndex: 'pctGrowth',
                                        key: 'pctGrowth',
                                        align: 'center',
                                        width: '30%',
                                    },
                                    {
                                        title: 'Crop Coefficient (Kc)',
                                        dataIndex: 'kc',
                                        key: 'kc',
                                        align: 'center',
                                        width: '30%',
                                        render: (value, _record, index) => (
                                            <InputNumber
                                                min={0}
                                                max={2}
                                                step={0.01}
                                                value={value}
                                                style={{ width: '100%' }}
                                                onChange={(nextValue) => updateCoeffRow(index + 1, 'kc', nextValue ?? null)}
                                            />
                                        ),
                                    },
                                    {
                                        title: 'Growth Stage Indicator',
                                        dataIndex: 'growth_stage_indicator',
                                        key: 'growth_stage_indicator',
                                        align: 'center',
                                        width: '40%',
                                        //render: (value, _record, index) => (
                                        //    <Input
                                        //        value={value || ''}
                                        //        onChange={(event) => updateCoeffRow(index + 1, 'growth_stage_indicator', event.target.value)}
                                        //    />
                                        //),
                                    },
                                ]}
                                pagination={false}
                                size="small"
                            />
                        )}
                    </div>
                </div>
            )}
        </>
    );
};


export default CropCoefficientsChart;
