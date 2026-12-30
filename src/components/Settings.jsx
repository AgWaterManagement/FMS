import { Form, Modal, Radio, Select } from 'antd';
import { useEffect } from 'react';

const Settings = ({
	open,
	onCancel,
	onSave,
	initialValues = {
		theme: 'dark',
		model: 'fao56',
	},
}) => {
	const [form] = Form.useForm();

	useEffect(() => {
		if (!open) {
			return;
		}

		form.setFieldsValue({
			theme: initialValues?.theme ?? 'dark',
			model: initialValues?.model ?? 'fao56',
		});
	}, [open, initialValues, form]);

	const handleOk = async () => {
		const values = await form.validateFields();
		onSave?.(values);
	};

	return (
		<Modal
			title="Settings"
			open={open}
			onCancel={onCancel}
			onOk={handleOk}
			okText="Save"
			destroyOnHidden
		>
			<Form
				form={form}
				layout="vertical"
				initialValues={{
					theme: initialValues?.theme ?? 'dark',
					model: initialValues?.model ?? 'fao56',
				}}
			>
				<Form.Item
					label="Theme"
					name="theme"
					rules={[{ required: true, message: 'Please select a theme' }]}
				>
					<Radio.Group
						optionType="button"
						buttonStyle="solid"
						options={[
							{ label: 'Light', value: 'light' },
							{ label: 'Dark', value: 'dark' },
						]}
					/>
				</Form.Item>

				<Form.Item
					label="Model"
					name="model"
					rules={[{ required: true, message: 'Please select a model' }]}
				>
					<Select
						placeholder="Select a model"
						options={[
							{ label: 'FAO56', value: 'fao56' },
							{ label: 'FAO56 Enhanced', value: 'fao56enh' },
							{ label: 'AquaCrop', value: 'aquacrop' },
						]}
					/>
				</Form.Item>
			</Form>
		</Modal>
	);
};

export default Settings;
