import { BrowserRouter, Routes, Route } from "react-router-dom";
// import Home from "../pages/Home";
import LoginPage from "../pages/auth/LoginPage";
import HomePage from "../pages/HomePage";
import Register from "../pages/auth/RegisterPage";
import ForgotPassword from "@/pages/auth/ForgotPasswordPage";
import Success from "@/pages/ForgotPasswordSuccessPage";

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgotpassword" element={<ForgotPassword />} />
                <Route path="/success" element={<Success />} />
            </Routes>
        </BrowserRouter>
    );
}