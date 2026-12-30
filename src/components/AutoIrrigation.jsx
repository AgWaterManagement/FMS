import { useEffect, useState } from "react";
import { Button, Checkbox, DatePicker, Form, InputNumber, Popconfirm, Row, Col, Space, Table, Tag, Divider, Radio } from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import dayjs from "dayjs";


/*
     columns - ['start','end','alre','idow','fpdep','fpday','fpact',
                   'mad','madDr','ksc','dsli','dsle','evnt','ifix',
                   'itdr','itfdr','ietrd','ietri','ietre','ettyp',
                   'iper','ieff','imin','imax','fw']
            Variables to determine if autoirrigation occurs or not:
            start - Autoirrigate only on start date or later
                    (str, 'yyyy-ddd')
            end   - Autoirrigate only on end date or earlier
                    (str, 'yyyy-ddd')
            alre  - Autoirrigate only after last reported irrigation
                    event (boolean)
            idow  - Autoirrigate only on specified days of the week
                    (str, '0123456')
                    (0:sun, 1:mon, 2:tue, 3:wed, 4:thu, 5:fri, 6:sat)
            fpdep - Threshold for forcasted precipitation depth
                    (float, mm)
            fpday : Number of days to consider forecasted precipitation
                    (float, days)
            fpact : Action if forecasted precip is above threshold
                    'proceed' - Proceed to autoirrigate anyway if needed
                    'cancel'  - Do not autoirrigate
                    'reduce'  - Deduct forecasted precip from
                                autoirrigation amount
            mad   - Management allowed depletion (float, mm/mm)
                    Autoirrigate if fractional root-zone soil water
                    depletion (fDr) >= mad
            madDr - Management allowed depletion (float, mm)
                    Autoirrigate if root-zone soil water depletion (Dr)
                    >= madDr
            ksc   - Critical value for transpiration reduction factor Ks
                    (float, 0-1, 1:full transpiration, 0:no trans.)
                    Autoirrigate if Ks <= ksc
            dsli  - Days since last irrigation event
                    (float, days)
                    Autoirrigate if days since last irrigation >= dsli
            dsle  - Days since last watering event, considering both
                    eff. precip and eff. irrigation (float, days)
                    Autoirrigate if days since last watering event
                    >= dsle
            evnt  - Minimum depth of effective precipitation and
                    effective irrigation to be considered a watering
                    event (float, mm)

            The default autoirrigation amount is root-zone soil water
            depletion (Dr, mm). Variables to alter this irrigation
            amount are as follows:

            ifix  - Apply a fixed autoirrigation amount (float, mm)
            itdr  - Target a specfic root-zone soil water depletion (Dr)
                    following autoirrigation (float, mm)
            itfdr - Target a specific fractional root-zone soil water
                    depletion following autoirrigation (float, mm/mm)
            ietrd - Replace ET minus effective precipitation from the
                    past given number of days (float, days)
            ietri - Replace ET minus effective precipitation since the
                    last irrigation event (boolean)
            ietre - Replace ET minus effective precipitation since the
                    last watering event (boolean)
            ettyp - Specify type of ET to replace
                    'ETa'  - Replace ETa less precip
                    'ETcm' - Replace ETcm less precip
                    'ETc'  - Replace ETc less precip
            iper  - Adjust the autoirrigation amount by a fixed
                    percentage (float, %)
            ieff  - Consider an application efficiency for
                    autoirrigation (float, %)
            imin  - Limit autoirrigation to >= minimum amount (float,mm)
            imax  - Limit autoirrigation to <= maximum amount (float,mm)

            fw    - Fraction of soil surface wetted (FAO-56 Table 20)
*/


const AutoIrrigation = () => {


  return (
    <>
      <Row gutter={16}>
        <Col xs={24}>
        </Col>
    </Row>
    </>
  );
};

export default AutoIrrigation;
