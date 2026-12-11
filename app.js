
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
