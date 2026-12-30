import { QuestionCircleTwoTone } from '@ant-design/icons';

const MoreInfo = ({ id }) => {
    const showFieldDefHelp = (e) => {
        e.stopPropagation(); // Prevent the click from propagating to the parent element

        // add a Popup to show information on the specific field
        switch (id) {
            case 'field_name':
                alert('Field Name: A unique name for your field. This helps you identify it easily.');
                break;
            case 'field_description':
                alert('Field Description: A brief description of your field. You can include details like soil type, crop history, etc.');
                break;
            case 'agrimet_station':
                alert('Agrimet Station: The nearest Agrimet weather station to your field. This helps in getting accurate weather data for irrigation management.');
                break;
            case 'current_crop':
                alert('Current Crop: The type of crop currently planted in your field. This is important for calculating irrigation needs based on crop water requirements.');
                break;
            case 'irrigation_type':
                alert('Irrigation System Type: The type of irrigation system used in your field (e.g., sprinkler, drip, flood). This affects how water is applied and managed.');
                break;
            case 'soil_type':
                alert('Soil Type: The type of soil in your field (e.g., sandy, loamy, clay). This affects water retention and drainage characteristics.');
                break;
            case 'field_capacity':
                alert('Field Capacity: The maximum amount of water the soil can hold after excess water has drained away. This is expressed as a percentage.');
                break;
            case 'water_holding_capacity':
                alert('Water Holding Capacity: The amount of water the soil can hold per inch of depth. This is important for understanding how much water is available for crops.');
                break;
            case 'management_allowable_depletion':
                alert('Management Allowable Depletion: The percentage of water that can be depleted from the soil before irrigation is needed. This helps in scheduling irrigation events.');
                break;
            case 'emergence_date':
                alert('Emergence Date: The date when the crop first emerges from the soil. This is important for tracking crop development stages.');
                break;
            case 'cover_over_10pct_date':
                alert('Cover Over 10% Date: The date when the crop cover exceeds 10%. This is used to assess crop growth and development.');
                break;
            case 'cover_over_70pct_date':
                alert('Cover Over 70% Date: The date when the crop cover exceeds 70%. This is used to assess crop maturity and water needs.');
                break;
            case 'maturity_date':
                alert('Maturity Date: The date when the crop reaches physiological maturity. This is important for planning harvest and irrigation management.');
                break;
            case 'end_of_growing_season':
                alert('End of Growing Season Date: The date when the crop growing season ends. This is important for planning irrigation and crop management.');
                break;
            case 'root_depth_start':
                alert('Root Depth Start: The initial root depth of the crop at emergence. This is important for understanding water uptake capabilities.');
                break;
            case 'max_managed_root_depth':
                alert('Max Managed Root Depth: The maximum root depth that can be managed for irrigation purposes. This is important for understanding how deep the crop can access water.');
                break;
            case 'init_crop_coeff':
                alert('Initial Crop Coefficient: The crop coefficient at the initial growth stage. This is used to estimate crop water needs during early growth.');
                break;
            case 'final_crop_coeff':
                alert('Final Crop Coefficient: The crop coefficient at full canopy development. This is used to estimate crop water needs during peak growth.');
                break;
            default:
                ;
        }
    }
    return (<QuestionCircleTwoTone id={id} onClick={showFieldDefHelp} style={{ marginLeft: '0.5em', fontSize: '1.3em' }} />)
}

export default MoreInfo;