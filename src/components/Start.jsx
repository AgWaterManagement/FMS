import { useEffect } from "react";
import { Form, Input, Button, Collapse, Divider, Typography, Checkbox, message } from 'antd';
import PropTypes from 'prop-types';
import dayjs from 'dayjs';
import { getCentroid } from "../helpers";

import {secrets} from "../secrets";

const { Text, Title } = Typography;

// Helper functions for cookies
function setCookie(name, value, days = 365) {
    const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/`;
}
function getCookie(name) {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
}

const Start = ({ setActiveTab, setUserGuid, setUserName, setUserFields, setLoading }) => {
    useEffect(() => {
        const userGuid = getCookie("fms_user_guid");
        const userName = getCookie("fms_user_name");
        if (userGuid) {
            setUserGuid(userGuid);
            setUserName(userName || "");
            fetchUserFields(userGuid);
            setActiveTab(2);
        }
    }, []);

    const [form] = Form.useForm();

    const fetchUserFields = async (userGuid) => {
        setLoading(true)
        try {
            const response = await fetch(`https://agwater.org:5556/fms/userFields?user_guid=${userGuid}`, {
                headers: {
                    "X-API-Key": secrets.fms_api_key
                }
            });
            if (!response.ok) {
                message.error("Failed to fetch user fields. Please try again later.");
                console.error("Failed to fetch user fields:", response.statusText);
                setLoading(false);
                return;
            }
            const result = await response.json();
            if (Array.isArray(result.fields)) {
                // for each field,convert the geometry fro a string to a GeoJSON object
                result.fields.forEach(field => {
                    if (field.geometry && typeof field.geometry === 'string') {
                        try {
                            field.geometry = JSON.parse(field.geometry);
                        } catch (e) {
                            console.error("Failed to parse geometry for field:", field, e);
                        }
                    }
                    field.is_dirty = false;
                    // convert date strings to dayjs objects for easier manipulation and UI integration
                    field.planting_date = field.planting_date ? dayjs(field.planting_date) : null;
                    field.emergence_date = field.emergence_date ? dayjs(field.emergence_date) : null;
                    field.maturity_date = field.maturity_date ? dayjs(field.maturity_date) : null;
                    field.end_of_growing_season_date = field.end_of_growing_season_date ? dayjs(field.end_of_growing_season_date) : null;

                    if ( field.model_parameters === null || typeof field.model_parameters !== 'object') {
                        field.model_parameters = {};
                    }

                    if (('irrigation_events' in field.model_parameters) === false) {
                        field.model_parameters.irrigation_events = [];
                    }

                    field.centroid = getCentroid(field.geometry);
                });
                setUserFields(result.fields);
            } else {
                message.error("Invalid response format for user fields.");
                console.error("Invalid response format for user fields:", result);
            }
        } catch (error) {
            message.error("Error fetching user fields. Please check your connection.");
            console.error("Error fetching user fields:", error);
        }
        setLoading(false)
    };

    const onFinish = async (values) => {
        try {
            // Authenticate user and get user_guid from backend
            const response = await fetch("https://agwater.org:5556/fms/authenticate", {
                method: "POST",
                headers: {
                    "X-API-Key": secrets.fms_api_key,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username: values.username,
                    password: values.password
                })
            });
            if (!response.ok) {
                message.error("Login failed. Please check your credentials.");
                return;
            }
            const result = await response.json();
            if (result && result.user_guid) {
                if (values.rememberMe) {
                    setCookie("fms_user_guid", result.user_guid);
                    setCookie("fms_user_name", values.username);
                    message.success("Login info saved. You will be auto-logged in next time.");
                }
                setActiveTab(2);
                setUserGuid(result.user_guid);
                setUserName(values.username);
                fetchUserFields(result.user_guid);
            } else {
                message.error("Login failed. Invalid response from server.");
            }
        } catch (err) {
            message.error("Login failed. Unable to connect to server.");
        }
    };

    const handleRegister = () => {
        window.location.href = '/register';
    };

    const handlePasswordReset = () => {
        // Implement password reset navigation if needed
    };

    return (
        <>
            <Title level={2} style={{ textAlign: "center", color: 'white' }}>Field Management System</Title>
            <Divider size='small' />
            <div style={{ fontSize: "1rem" }}>
                <Collapse
                    bordered={false}
                    defaultActiveKey={['1']}
                    items={[
                        {
                            key: '1',
                            label: 'Overview of this Tool',
                            children: <p style={{ color: 'white' }}>The Field Management System is a new tool developed by Oregon State University's
                                <a href='/agtap'>Ag Water team</a> to
                                assist growers in managing irrigation and fertilization for agricultural fields around the state.
                                It includes state of the art algorithms for estimating crop growth and yield for individual fields.
                                It allows you to track and manage crop growth, irrigation, and fertilization levels, provides
                                estimates of crop water status and yield, and helps you make informed decisions related to
                                irrigation and fertilization.
                            </p>
                        },
                        {
                            key: '2',
                            label: 'Getting Started',
                            children: <p style={{ color: 'white' }}>
                                To get started, we ask you to register an account with the Field Management System and log in. We can not
                                "see" your password, so we suggest you store your login information in a secure location, preferably in a password manager.
                                Use the "New User? Register here" link below to create an account.
                                <br />
                                <br />
                                We also provide a "guest" login option that allows you to explore the system without
                                registering an account. This is a great way to see how the system works and
                                what it can do for you before committing to an account.
                            </p>
                        },
                        {
                            key: '3',
                            label: 'Data Privacy and Security',
                            children: <p style={{ color: 'white' }}>This tool is designed to help you manage your fields effectively while ensuring
                                the security and privacy of your data.  Smart field management requires data, and this tools collects and stores information
                                about your cropping systems and fields.  We store this data for your convenience and to provide a history
                                of your management decisions to better inform the recommndations generated by this tool.
                                We take concerns about privacy and data security very seriously, and we will never share your data with anyone
                                without your explicit permission. Your data will never leave the secure server housed at Oregon State University.
                            </p>

                        },
                        {
                            key: '4',
                            label: 'Feedback',
                            children: <p style={{ color: 'white' }}>
                                If you have questions or comments about this tool, please reach out to the
                                <a href='mailto:ag-water.oregonstate.edu'> Oregon State University Ag Water team.</a>.
                            </p>
                        }
                    ]}
                />

                <Divider size='small' />

            </div>

            <div style={{ width: '100%', maxWidth: 420, margin: "2em auto" }}>
                <Title level={3} style={{ textAlign: "center" }}>User Login</Title>
                <Form
                    form={form}
                    name="login"
                    layout="vertical"
                    onFinish={onFinish}
                    initialValues={{ rememberMe: false }}
                >
                    <Form.Item
                        label="Username"
                        name="username"
                        rules={[{ required: true, message: 'Please input your username!' }]}
                    >
                        <Input />
                    </Form.Item>

                    <Form.Item
                        label="Password"
                        name="password"
                        rules={[{ required: true, message: 'Please input your password!' }]}
                    >
                        <Input.Password />
                    </Form.Item>

                    <Form.Item
                        name="rememberMe"
                        valuePropName="checked"
                        style={{ marginBottom: 0 }}
                    >
                        <Checkbox>
                            Remember me (not recommended for public/shared computers)
                        </Checkbox>
                    </Form.Item>
                    <br /><br />

                    <Form.Item>
                        <Button type="primary" htmlType="submit" block>
                            Log in
                        </Button>
                    </Form.Item>
                </Form>
                <div style={{ textAlign: "center", marginTop: 12 }}>
                    <Button type="link" style={{ color: 'yellow' }} onClick={handleRegister} >
                        New User? Tap here to register...
                    </Button>
                    <br />
                    <Button type="link" style={{ color: 'yellow' }} onClick={handlePasswordReset} >
                        Forgot your password?  Tap here to reset it...
                    </Button>
                </div>

                <div style={{ textAlign: "center", fontSize: "1.2rem", marginTop: "1.5em" }}>
                    <Button type="primary" className='button' onClick={() => setActiveTab(2)}>
                        Continue as Guest
                    </Button>
                </div>
            </div>
        </>
    );
};

Start.propTypes = {
    setStart: PropTypes.func.isRequired,
};

export default Start;