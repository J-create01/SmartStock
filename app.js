
// ==========================================
// SMARTSTOCK AUTHENTICATION
// Version 1.0
// ==========================================

import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

import {
    SUPABASE_URL,
    SUPABASE_KEY
} from "./config.js";

// Initialize Supabase connection

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Login page elements

const loginForm = document.getElementById("login-form");
const loginButton = document.getElementById("login-button");
const loginMessage = document.getElementById("login-message");

// Display login messages

function showMessage(message, type = "error") {
    loginMessage.textContent = message;
    loginMessage.className = type;
}

// Verify employee authorization

async function verifyEmployee(userId) {

    const { data, error } = await supabase
        .from("employees")
        .select("id, full_name, role, is_active")
        .eq("id", userId)
        .eq("is_active", true)
        .maybeSingle();

    if (error) {
        throw new Error(
            "Unable to verify employee permissions."
        );
    }

    return data;
}

// Handle employee login

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = document
        .getElementById("email")
        .value.trim();

    const password = document
        .getElementById("password")
        .value;

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";
    loginMessage.textContent = "";

    try {

        // Authenticate with Supabase

        const { data, error } =
            await supabase.auth.signInWithPassword({
                email,
                password
            });

        if (error || !data.user) {
            throw new Error(
                "Unable to sign in. Please check your credentials."
            );
        }

        // Check employee permissions

        const employee = await verifyEmployee(
            data.user.id
        );

        if (!employee) {
            throw new Error(
                "Your account is not authorized."
            );
        }

        // Login successful

        showMessage(
            `Welcome, ${employee.full_name}!`,
            "success"
        );

        window.location.replace("./dashboard.html");

    } catch (error) {

        await supabase.auth.signOut();

        showMessage(
            error.message || "Login failed. Please try again."
        );

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "Sign in";

    }

});


// ==========================================
// SMARTSTOCK FORGOT PASSWORD
// ==========================================

const forgotPasswordButton =
    document.getElementById("forgot-password-button");

forgotPasswordButton.addEventListener(
    "click",
    async () => {

        const emailInput =
            document.querySelector('input[type="email"]');

        const email = emailInput.value.trim();

        const message =
            document.getElementById("login-message");

        if (!email || !emailInput.checkValidity()) {
            message.textContent =
                "Please enter a valid email address first.";

            emailInput.focus();
            return;
        }

        forgotPasswordButton.disabled = true;
        forgotPasswordButton.textContent =
            "Sending recovery email...";

        try {

            const { error } =
                await supabase.auth.resetPasswordForEmail(
                    email,
                    {
                        redirectTo:
                            "https://smartstock-8wk.pages.dev/reset-password.html"
                    }
                );

            if (error) {
                throw error;
            }

            message.textContent =
                "If your account exists, a password " +
                "recovery link will be sent to your email.";

            message.style.color = "#15803d";

        } catch (error) {

            message.textContent =
                "Unable to send recovery email. " +
                "Please try again later.";

            message.style.color = "#dc2626";

        } finally {

            forgotPasswordButton.disabled = false;
            forgotPasswordButton.textContent =
                "Forgot password?";

        }

    }
);

