import { Route, Routes } from 'react-router-dom';
import FieldManagementSystem from '../components/FMS';

const AppRoutes = ({ model }) => (
    <Routes>
        <Route path="/" element={<FieldManagementSystem model={model} />} />
    </Routes>
);

export default AppRoutes;
