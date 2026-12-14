function init_table(start_power, step_count, power_increment) {
    const lactate_table = document.getElementById("lactate_table");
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

function analyze_lactate() {
    const lactate_table = document.getElementById("lactate_table");
    const tbody = lactate_table.tBodies[0];
    const data_rows = Array.from(tbody.rows).map(row => 
        Array.from(row.cells).map(cell => cell.textContent.trim())
    );
    console.log(data_rows);
}

init_table(document.getElementById("start_power").value, document.getElementById("step_count").value, document.getElementById("power_increment").value);