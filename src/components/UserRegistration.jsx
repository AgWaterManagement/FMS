import React, { useState } from "react";
import { Form, Input, Button, Checkbox, Typography, message } from "antd";

const { Title } = Typography;


const UserRegistration = () => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);

    const onFinish = async (values) => {
        setLoading(true);
        try {
            const response = await fetch("https://agwater.org:5556/fms/register", {
                method: "POST",
                headers: {
                    "X-API-Key": "fms-web-app",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(values),
            });
            if (!response.ok) throw new Error("Registration failed");
            message.success("Registration successful!");
            form.resetFields();
        } catch (err) {
            message.error(err.message || "Registration failed");
        } finally {
            setLoading(false);
            // redirect to https://agwater.org:5556/fms/login
            window.location.href = "https://fms.agwater.org";
        }
    };

    return (
        <div style={{ maxWidth: 350, margin: "2em auto" }}>
            <Title level={3} style={{ textAlign: "center" }}>New User Registration</Title>

            <Form
                form={form}
                layout="vertical"
                onFinish={onFinish}
                initialValues={{ receiveText: false }}
            >
                <Form.Item
                    label="Username"
                    name="username"
                    rules={[{ required: true, message: "Please enter a username" }]}
                >
                    <Input />
                </Form.Item>
                <Form.Item
                    label="Password"
                    name="password"
                    rules={[
                        { required: true, message: "Please enter a password" },
                        { min: 6, message: "Password must be at least 6 characters" },
                    ]}
                    hasFeedback
                >
                    <Input.Password />
                </Form.Item>
                <Form.Item
                    label="Confirm Password"
                    name="confirm"
                    dependencies={["password"]}
                    hasFeedback
                    rules={[
                        { required: true, message: "Please confirm your password" },
                        ({ getFieldValue }) => ({
                            validator(_, value) {
                                if (!value || getFieldValue("password") === value) {
                                    return Promise.resolve();
                                }
                                return Promise.reject(
                                    new Error("Passwords do not match")
                                );
                            },
                        }),
                    ]}
                >
                    <Input.Password />
                </Form.Item>
                <Form.Item
                    label="Full Name"
                    name="name"
                    rules={[{ required: true, message: "Please enter your name" }]}
                >
                    <Input />
                </Form.Item>
                <Form.Item
                    label="Email"
                    name="email"
                    rules={[
                        { required: true, message: "Please enter your email" },
                        { type: "email", message: "Please enter a valid email" },
                    ]}
                >
                    <Input />
                </Form.Item>
                <Form.Item
                    name="receiveText"
                    valuePropName="checked"
                >
                    <Checkbox>
                        Do you want to receive text notifications?
                    </Checkbox>
                </Form.Item>
                <p>
                    You will need to provide a mobile phone number below to receive text messages
                </p>
                <Form.Item
                    label="Mobile Phone Number"
                    name="mobile"
                    rules={[
                        ({ getFieldValue }) => ({
                            validator(_, value) {
                                if (getFieldValue("receiveText")) {
                                    if (!value) {
                                        return Promise.reject(
                                            new Error("Mobile phone number is required for text notifications")
                                        );
                                    }
                                    // Simple phone validation (customize as needed)
                                    if (!/^\d{10,15}$/.test(value)) {
                                        return Promise.reject(
                                            new Error("Enter a valid phone number")
                                        );
                                    }
                                }
                                return Promise.resolve();
                            },
                        }),
                    ]}
                >
                    <Input />
                </Form.Item>
                <Form.Item>
                    <Button type="primary" htmlType="submit" loading={loading}>
                        Register
                    </Button>
                </Form.Item>
            </Form>

        </div>
    );
};

export default UserRegistration;