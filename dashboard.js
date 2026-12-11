
// ==========================================
// SMARTSTOCK DASHBOARD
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

let currentEmployee = null;
let currentSession = null;

// Helper functions

function element(id) {
    return document.getElementById(id);
}

function formatNumber(value) {
    return Number(value ?? 0).toLocaleString("en-US");
}

function formatCurrency(value) {
    return "XCG " + Number(value ?? 0).toLocaleString(
        "en-US",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    );
}

function showMessage(message, type = "error") {
    element("dashboard-message").textContent = message;
    element("dashboard-message").className = type;
}

// Verify authenticated employee

async function verifyAccess() {

    const { data, error } =
        await supabase.auth.getUser();

    if (error || !data.user) {
        window.location.replace("./index.html");
        return false;
    }

    const { data: employee, error: employeeError } =
        await supabase
            .from("employees")
            .select("id, full_name, role, is_active")
            .eq("id", data.user.id)
            .eq("is_active", true)
            .maybeSingle();

    if (employeeError) {
        throw employeeError;
    }

    if (!employee) {
        await supabase.auth.signOut();
        window.location.replace("./index.html");
        return false;
    }

    currentEmployee = employee;

    return true;
}

// Display employee information

function displayEmployee() {

    element("welcome-name").textContent =
        `Welcome, ${currentEmployee.full_name}!`;

    element("employee-role").textContent =
        currentEmployee.role === "admin"
            ? "Administrator · Inventory management"
            : "Employee · Inventory management";

    element("employees-button").hidden =
        currentEmployee.role !== "admin";
}

// Retrieve active inventory session

async function loadInventorySession() {

    const { data, error } = await supabase
        .from("inventory_sessions")
        .select("id, session_name, inventory_year, status")
        .eq("status", "open")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) {
        throw error;
    }

    currentSession = data;

    if (!data) {

        element("session-name").textContent =
            "No active inventory session";

        element("session-status").textContent =
            "Closed";

        element("session-status").className =
            "status-closed";

        return;
    }

    element("session-name").textContent =
        data.session_name;

    element("session-status").textContent =
        "● Open";

    element("session-status").className =
        "status-open";
}

// Retrieve inventory statistics

async function loadStatistics() {

    const { data, error } = await supabase
        .rpc("get_dashboard_stats", {
            p_session_id: currentSession?.id ?? null
        })
        .single();

    if (error) {
        throw error;
    }

    element("total-products").textContent =
        formatNumber(data.total_products);

    element("counted-products").textContent =
        formatNumber(data.counted_products);

    element("inventory-cost").textContent =
        formatCurrency(data.inventory_cost);

    element("retail-value").textContent =
        formatCurrency(data.retail_value);
}

// Employee sign out

element("logout-button").addEventListener(
    "click",
    async () => {

        element("logout-button").disabled = true;

        try {

            const { error } =
                await supabase.auth.signOut();

            if (error) {
                throw error;
            }

            window.location.replace("./index.html");

        } catch (error) {

            showMessage(
                "Unable to sign out. Please try again."
            );

            element("logout-button").disabled = false;
        }
    }
);

// Respond to expired or ended sessions

supabase.auth.onAuthStateChange((event) => {

    if (event === "SIGNED_OUT") {
        element("dashboard").hidden = true;
        window.location.replace("./index.html");
    }

});

// Initialize dashboard

async function initializeDashboard() {

    try {

        const authorized = await verifyAccess();

        if (!authorized) {
            return;
        }

        displayEmployee();

        await loadInventorySession();
        await loadStatistics();

        element("loading-screen").hidden = true;
        element("dashboard").hidden = false;

    } catch (error) {

        console.error("Dashboard error:", error);

        element("loading-message").textContent =
            "Unable to load SmartStock. Please refresh or sign in again.";

    }
}

initializeDashboard();
