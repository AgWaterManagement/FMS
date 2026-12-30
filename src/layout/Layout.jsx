import { useState } from 'react';
//import { Input } from 'antd';
import { Link } from 'react-router-dom';
import { useMediaQuery } from 'react-responsive';
import AppRoutes from '../routes/AppRoutes';
import Settings from '../components/Settings';

//import awLogo from '../../assets/images/AgWaterLogo.jpg'
import osuLogo from '../assets/images/OSU_horizontal_2C_O_over_W.png'
import osuLogo2 from '../assets/images/OSU_horizontal_2C_W_over_B.png'

import { SearchOutlined, SettingOutlined } from '@ant-design/icons';
import { ConfigProvider } from 'antd';
import {darkTheme, lightTheme} from '../themes.js'; // Assuming you have a theme file for Ant Design


// Helper functions for cookies
function setCookie(name, value, days = 365) {
    const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/`;
}

function getCookie(name) {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
}

const AppLayout = () => {
    const [isDarkMode, setIsDarkMode] = useState(() => getCookie('fms_theme') !== 'light');
    const [selectedModel, setSelectedModel] = useState(() => getCookie('fms_model') || 'fao56enh');
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const handleSaveSettings = ({ theme: selectedTheme, model }) => {
        const nextIsDarkMode = selectedTheme === 'dark';
        setIsDarkMode(nextIsDarkMode);
        setSelectedModel(model);
        setCookie('fms_theme', nextIsDarkMode ? 'dark' : 'light');
        setCookie('fms_model', model);
        setIsSettingsOpen(false);
    };

    const isDesktopOrLaptop = useMediaQuery({ query: '(min-width: 1224px)' })
    const isTabletOrMobile = useMediaQuery({ query: '(max-width: 1224px)' })
    const isMobile = useMediaQuery({ query: '(max-width: 800px)' })
    //const isPortrait = useMediaQuery({ query: '(orientation: portrait)' })
    //const isRetina = useMediaQuery({ query: '(min-resolution: 2dppx)' })
    //const isDesktopDevice = useMediaQuery({ query: "(min-device-width: 1200px)", });  
    isMobile ? console.log('on mobile') : isTabletOrMobile ? console.log('on tablet') : console.log('on laptop/desktop');


    const topMenu = (<>
        <Link className='nav-item' to="/about">About</Link>
        <Link className='nav-item' to="/login">Login</Link>
        <Link className='nav-item' to="/search"><SearchOutlined /></Link>
        <span className='nav-item' style={{ marginRight: '1em', cursor: 'pointer' }} onClick={() => setIsSettingsOpen(true)}>
            <SettingOutlined />
        </span>
    </>
    )

    return (
        <>
        <div style={{backgroundColor: isDarkMode ? '#000000' : '#f0f0f0'}}>

                {/* Set up page top banner/top navigation menu */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'left', backgroundColor: 'rgb(215,63,9)', 'paddingLeft': '3px' }}>
                  
                    <Link className='top-link' to="/">
                        <img src={osuLogo2} className="logo" alt="logo" />
                    </Link>

                    {/* app bar title */}
                    {isDesktopOrLaptop && (
                        <Link className='top-link' to="/" style={{ paddingLeft: '1em' }}>
                            <span className='osu-brand'>Field Management System</span>
                        </Link>
                    )}

                    {/* this nav should be right-justified on desktop, separate menu on mobile*/}
                    {isDesktopOrLaptop && (<>
                        <nav className='nav-main' >
                            {topMenu}
                        </nav>
                    </>)}
                </div>

                {/* mobile banner */}
                {isTabletOrMobile && (
                    <div style={{ textAlign: 'center', backgroundColor: 'white' }}>
                        <Link className='top-link' to="/" style={{ paddingLeft: '1em', color: 'black', fontSize: 'large', fontFamily: 'OSU-text' }}>
                            <span>Field Management System</span>
                        </Link>
                    </div>
                )}


                {/* mobile nav menu */}
                {isTabletOrMobile && (<div>
                    <nav className='nav-main' style={{ textAlign: 'center', backgroundColor: 'darkslategray', padding: '0.25em' }} >
                        {topMenu}
                    </nav>
                </div>)}

                <ConfigProvider theme={isDarkMode ? darkTheme : lightTheme}>
                    <AppRoutes theme={isDarkMode ? darkTheme : lightTheme} model={selectedModel} />
                    <Settings
                        open={isSettingsOpen}
                        onCancel={() => setIsSettingsOpen(false)}
                        onSave={handleSaveSettings}
                        initialValues={{
                            theme: isDarkMode ? 'dark' : 'light',
                            model: selectedModel,
                        }}
                    />
                </ConfigProvider>

                <footer className="footer clearfix">
                    <hr />
                    <a href='http://oregonstate.edu'>
                        <img src={osuLogo} className="osu-logo" alt="Oregon State University" />
                    </a>
                </footer>
            </div>
            
        </>

    )
}

export default AppLayout;
