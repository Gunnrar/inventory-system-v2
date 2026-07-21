const EMAIL_RE = /^\S+@\S+\.\S+$/;

/** Returns an error message for an email value, or undefined if valid. */
export function validateEmail(value) {
    if (!value.trim()) return "Enter your email address.";
    if (!EMAIL_RE.test(value)) return "That email doesn't look right.";
    return undefined;
}

/** Returns an error message for a "sign in" password (just presence), or undefined. */
export function validateRequiredPassword(value) {
    if (!value) return "Enter your password.";
    return undefined;
}

/** Returns an error message for a "new" password (presence + min length), or undefined. */
export function validateNewPassword(value, minLength = 8) {
    if (!value) return "Enter a password.";
    if (value.length < minLength) return `Use at least ${minLength} characters.`;
    return undefined;
}

/** Returns an error message if confirmation doesn't match password, or undefined. */
export function validateConfirmation(password, confirmation) {
    if (confirmation !== password) return "Passwords don't match.";
    return undefined;
}

/** Returns an error message for a required text field (e.g. name), or undefined. */
export function validateRequired(value, message = "This field is required.") {
    if (!value.trim()) return message;
    return undefined;
}