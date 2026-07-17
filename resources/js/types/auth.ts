export interface LoginFormData {
    username: string;
    password: string;
    [key: string]: string;
}

export interface LoginFormErrors {
    username?: string;
    password?: string;
}