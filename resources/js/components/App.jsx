import { BrowserRouter, Routes, Route } from "react-router-dom";
// import Home from "../pages/Home";
import LoginPage from "../pages/auth/LoginPage";
import HomePage from "../pages/HomePage";

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
            </Routes>
        </BrowserRouter>
    );
}