import { useEffect, useState } from "react";
import { Button, Checkbox, DatePicker, Form, InputNumber, Popconfirm, Row, Col, Space, Table, Tag, Divider, Radio } from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

const formatDate = (dateValue) => {
  if (!dateValue) {
    return "-";
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return String(dateValue);
  }

  return date.toLocaleDateString(undefined, { month: "numeric", day: "numeric" });
};

const IrrigationTable = ({
  dataSource = [],
  loading = false,
  rowKey = "id",
  onEdit,
  onDelete,
  onChange,
}) => {
  const [tableData, setTableData] = useState(dataSource);
  const [isAddFormVisible, setIsAddFormVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [irrigationMode, setIrrigationMode] = useState("auto");
  const [form] = Form.useForm();

  useEffect(() => {
    setTableData(dataSource);
  }, [dataSource]);

  const getRecordKey = (record, index) => {
    if (typeof rowKey === "function") {
      return rowKey(record);
    }

    return record?.[rowKey] ?? index;
  };

  const updateRows = (rows) => {
    setTableData(rows);
    onChange?.(rows);
  };

  const showAddForm = () => {
    form.setFieldsValue({
      date: dayjs(),
      irrigationAmount: 1,
      isRecurring: false,
      recurrenceIntervalDays: null,
      recurrenceEndDate: null,
    });
    setIsAddFormVisible(true);
  };

  const hideAddForm = () => {
    setIsAddFormVisible(false);
    form.resetFields();
  };

  const handleAddIrrigationEvent = async () => {
    try {
      setSaving(true);
      const values = await form.validateFields();

      const newRecord = {
        id: Date.now(),
        date: values.date.format("YYYY-MM-DD"),
        irrigationAmount: values.irrigationAmount,
        isRecurring: !!values.isRecurring,
        recurrenceIntervalDays: values.isRecurring ? values.recurrenceIntervalDays : null,
        recurrenceEndDate:
          values.isRecurring && values.recurrenceEndDate
            ? values.recurrenceEndDate.format("YYYY-MM-DD")
            : null,
      };

      updateRows([...tableData, newRecord]);
      hideAddForm();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (record) => {
    const targetKey = getRecordKey(record);
    const nextRows = tableData.filter((item, index) => getRecordKey(item, index) !== targetKey);
    updateRows(nextRows);
    onDelete?.(record, nextRows);
  };

  const columns = [
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: (value) => formatDate(value),
    },
    {
      title: "Amount",
      dataIndex: "irrigationAmount",
      key: "irrigationAmount",
      render: (value) => {
        if (value === null || value === undefined || value === "") {
          return "-";
        }

        return value + " in";
      },
    },
    {
      title: "Recurrence",
      key: "recurrence",
      render: (_, record) => {
        if (!record?.isRecurring) {
          return <Tag>Not recurring</Tag>;
        }

        if (!record?.recurrenceIntervalDays) {
          return <Tag color="gold">Recurring</Tag>;
        }

        if (record?.recurrenceEndDate) {
          return (
            <Tag color="blue">
              Every {record.recurrenceIntervalDays} days until {formatDate(record.recurrenceEndDate)}
            </Tag>
          );
        }

        return <Tag color="blue">Every {record.recurrenceIntervalDays} days</Tag>;
      },
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Space size="small">
          <Button type="link" icon={<EditOutlined />} aria-label="Edit irrigation event" onClick={() => onEdit?.(record)} />
          <Popconfirm
            title="Delete irrigation record"
            description="Are you sure you want to delete this row?"
            okText="Delete"
            cancelText="Cancel"
            onConfirm={() => handleDelete(record)}
          >
            <Button danger type="link" icon={<DeleteOutlined />} aria-label="Delete irrigation event" />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Row gutter={16}>
        <Col xs={24}>
          <Radio.Group
            value={irrigationMode}
            onChange={(e) => setIrrigationMode(e.target.value)}
          >
            <Space direction="vertical">
              <Radio value="auto">Auto-Irrigate based on meeting crop demand</Radio>
              <Radio value="manual">Use User-defined Irrigation Schedule</Radio>
            </Space>
          </Radio.Group>
        </Col>
      </Row>
      <Divider />

      {irrigationMode === "manual" ? (
        <>
          <Button type="primary" onClick={showAddForm} style={{ marginBottom: 12 }}>
            Add New Irrigation Event
          </Button>
          {isAddFormVisible ? (
            <div style={{ marginBottom: 16, border: "1px solid #d9d9d9", borderRadius: 8, padding: 16 }}>
              <Divider orientation="center">Add Irrigation Event</Divider>
              <Form form={form} layout="vertical">
                <Row gutter={16}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Date"
                      name="date"
                      rules={[{ required: true, message: "Please select a date" }]}
                    >
                      <DatePicker style={{ width: "100%" }} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Irrigation Amount"
                      name="irrigationAmount"
                      rules={[{ required: true, message: "Please enter irrigation amount" }]}
                    >
                      <InputNumber min={0} style={{ width: "100%" }} addonAfter="in" />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col xs={24} md={8}>
                    <Form.Item name="isRecurring" valuePropName="checked" style={{ marginBottom: 0 }}>
                      <Checkbox>Recurring event</Checkbox>
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item shouldUpdate noStyle>
                  {({ getFieldValue }) => {
                    const isRecurring = getFieldValue("isRecurring");

                    if (!isRecurring) {
                      return null;
                    }

                    return (
                      <Row gutter={16}>
                        <Col xs={24} md={12}>
                          <Form.Item
                            label="Recurrence Interval"
                            name="recurrenceIntervalDays"
                            rules={[
                              { required: true, message: "Please enter recurrence interval in days" },
                              { type: "number", min: 1, message: "Interval must be at least 1 day" },
                            ]}
                          >
                            <InputNumber min={1} style={{ width: "100%" }} addonAfter="days" />
                          </Form.Item>
                          <span style={{ color: "#ddd" }}>
                            Specify how often this event recurs. For example, "7" means every 7 days.
                          </span>
                          <br />
                          <br />
                        </Col>
                        <Col xs={24} md={12}>
                          <Form.Item
                            label="Recurrence End Date"
                            name="recurrenceEndDate"
                            rules={[{ required: true, message: "Please select when recurrence should end" }]}
                          >
                            <DatePicker style={{ width: "100%" }} />
                          </Form.Item>
                          <span style={{ color: "#ddd" }}>
                            If you want the event to recur indefinitely, leave the "Recurrence End Date" blank.
                          </span>
                          <br />
                          <br />
                        </Col>
                      </Row>
                    );
                  }}
                </Form.Item>

                <Space>
                  <Button type="primary" onClick={handleAddIrrigationEvent} loading={saving}>
                    Add Event
                  </Button>
                  <Button ghost onClick={hideAddForm}>Cancel</Button>
                </Space>
              </Form>
            </div>
          ) : null}

          <Table
            columns={columns}
            dataSource={tableData}
            loading={loading}
            rowKey={rowKey}
            pagination={false}
          />
        </>
      ) : null}
    </>
  );
};

export default IrrigationTable;
