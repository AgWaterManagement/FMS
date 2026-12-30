import { useEffect, useState } from "react";
import { Form, Table, Input } from "antd";

const normalizeProperties = (items) => {
	if (!Array.isArray(items)) {
		return [];
	}

	return items.map((item) => ({
		name: item?.name ?? "",
		label: item?.label ?? "",
		value: item?.value ?? "",
		units: item?.units ?? ""
	}));
};

const PropertySheet = (props) => {
	const {
		properties = [],
		onChange,
		className = "",
		disabled = false
	} = props;

	const [rows, setRows] = useState(() => normalizeProperties(properties));

	useEffect(() => {
		setRows(normalizeProperties(properties));
	}, [properties]);

	const updateCell = (rowIndex, key, nextValue) => {
		setRows((prevRows) => {
			const nextRows = prevRows.map((row, idx) => {
				if (idx !== rowIndex) {
					return row;
				}
				return { ...row, [key]: nextValue };
			});

			if (typeof onChange === "function") {
				onChange(nextRows);
			}

			return nextRows;
		});
	};

	const columns = [
		{
			title: "Parameter",
			dataIndex: "label",
			key: "name",
			render: (value) => <span>{value}</span>
		},
		{
			title: "Value",
			dataIndex: "value",
			key: "value",
			render: (value, row, index) => (
				<Form.Item
					name={name}
					rules={[{ required: true, message: "Value is required" }]}
					style={{ marginBottom: 0 }}
				>
					<Input
						type="text"
						value={value}
						disabled={disabled}
						onChange={(e) => updateCell(index, "value", e.target.value)}
					/>
				</Form.Item>
			)
		},
		{
			title: "Units",
			dataIndex: "units",
			key: "units",
			render: (value) => <span>{value}</span>
		}
	];

	return (
		<Table
			className={className}
			columns={columns}
			dataSource={rows}
			rowKey={(record, index) => `${record.name}-${index}`}
			pagination={false}
		/>
	);
};

export default PropertySheet;
