import { reset_guide, start_guide, on_test_stopped } from "./guide.js";
import { analyze_lactate } from "./analysis.js";

const setup_form = document.getElementById("setup-form");
const start_button = document.getElementById("start-button");
const stop_button = document.getElementById("stop-button");
const reset_button = document.getElementById("reset-button");
const lactate_table = document.getElementById("lactate_table");

function init() {
    setup_form.addEventListener("submit", (e) => {
        e.preventDefault();
        const setup_config = new FormData(setup_form);
        start_recording(setup_config);
        start_guide(setup_config);
    });

    stop_button.onclick = stop_recording;
    reset_button.onclick = reset;

    const last_meal_datetime_input = document.getElementById("last_meal_datetime");
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    const now_formatted_str = now.toISOString().slice(0, 16);
    last_meal_datetime_input.value = now_formatted_str;
    last_meal_datetime_input.max = now_formatted_str;
    reset_guide();
}

function start_recording(config) {
    const start_power = config.get("start_power");
    const step_count = config.get("step_count");
    const power_increment = config.get("power_increment");
    init_recording_table(start_power, step_count, power_increment);

    start_button.hidden = true;
    stop_button.hidden = false;
    disable_setup_form();
}

function stop_recording() {
    disable_editing_lactate_table();
    analyze_lactate();
    on_test_stopped();
    stop_button.hidden = true;
    reset_button.hidden = false;
}

function reset() {
    enable_setup_form();
    init_recording_table(0, 0, 0);  // Clear recording table
    clear_analysis_result();
    reset_guide();
    reset_button.hidden = true;
    start_button.hidden = false;
}

function init_recording_table(start_power, step_count, power_increment) {
    const num_cols = lactate_table?.tHead?.rows[0]?.childElementCount || 0;
    const tbody = lactate_table.tBodies[0];
    tbody.innerHTML = "";
    for (let row = 0; row < step_count; row++) {
        const new_row = tbody.insertRow()
        for (let col = 0; col < num_cols; col++) {
            const cell = new_row.insertCell(col)
            cell.contentEditable = "true"
        }
        new_row.cells[0].textContent = Number(start_power) + Number(row * power_increment);
    }
}

function clear_analysis_result() {
    const canvas = document.getElementById("lactate_plot");
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const analysis_result_table = document.getElementById("analysis_result_table")
    const tbody = analysis_result_table.tBodies[0];
    const num_cols = tbody.rows[0].cells.length;
    const num_rows = tbody.rows.length;

    for (let i = 1; i < num_rows; i++) {
        for (let j = 1; j < num_cols; j++) {
            tbody.rows[i].cells[j].innerHTML = '-';
        }
    }
}

function disable_setup_form() {
    const athlete_details = document.getElementById("athlete-details");
    const test_details = document.getElementById("test-details");

    athlete_details.disabled = true;
    test_details.disabled = true;
}

function enable_setup_form() {
    const athlete_details = document.getElementById("athlete-details");
    const test_details = document.getElementById("test-details");

    athlete_details.disabled = false;
    test_details.disabled = false;
}

function disable_editing_lactate_table() {
    const tbody = lactate_table.tBodies[0];
    const num_cols = lactate_table?.tHead?.rows[0]?.cells.length || 0;
    const num_rows = tbody.rows.length;

    for (let row = 0; row < num_rows; row++) {
        for (let col = 0; col < num_cols; col++) {
            tbody.rows[row].cells[col].contentEditable = false;
        }
    }
}


init();