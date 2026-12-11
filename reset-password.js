
// ==========================================
// SMARTSTOCK PASSWORD RECOVERY
// Version 1.0
// ==========================================

import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

import {
    SUPABASE_URL,
    SUPABASE_KEY
} from "./config.js";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const form = document.getElementById("reset-form");
const message = document.getElementById("reset-message");
const button = form.querySelector("button");

let recoveryAuthorized = false;

function showMessage(text, type = "error") {
    message.textContent = text;
    message.className = type;
}

// Verify the password recovery session

supabase.auth.onAuthStateChange((event, session) => {

    if (event === "PASSWORD_RECOVERY" && session) {

        recoveryAuthorized = true;

        form.hidden = false;

        showMessage(
            "Enter your new password below.",
            "success"
        );

    }

    if (event === "SIGNED_OUT") {
        recoveryAuthorized = false;
        form.hidden = true;
    }

});

// Check for expired or invalid recovery links

async function checkRecovery() {

    await supabase.auth.getSession();

    if (!recoveryAuthorized) {
        showMessage(
            "Recovery link is invalid or expired. " +
            "Return to login and request a new link."
        );
    }

}

checkRecovery();

// Update password

form.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!recoveryAuthorized) {
        showMessage("A valid recovery link is required.");
        return;
    }

    const password =
        document.getElementById("new-password").value;

    const confirmation =
        document.getElementById("confirm-password").value;

    if (password.length < 12) {
        showMessage(
            "Password must contain at least 12 characters."
        );
        return;
    }

    if (password !== confirmation) {
        showMessage("Passwords do not match.");
        return;
    }

    button.disabled = true;
    button.textContent = "Updating password...";

    try {

        const { error } = await supabase.auth.updateUser({
            password: password
        });

        if (error) {
            throw error;
        }

        form.reset();
        form.hidden = true;
        recoveryAuthorized = false;

        const { error: signOutError } =
            await supabase.auth.signOut();

        if (signOutError) {
            showMessage(
                "Password updated. Please close this page " +
                "and sign out before logging in again.",
                "success"
            );
            return;
        }

        showMessage(
            "Password updated successfully! " +
            "Return to login using your new password.",
            "success"
        );

    } catch (error) {

        showMessage(
            "Unable to update password. " +
            "Please request a new recovery link."
        );

    } finally {

        button.disabled = false;
        button.textContent = "Update password";

    }

});
