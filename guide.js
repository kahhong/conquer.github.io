const guide_h1 = document.getElementById("guide");

function update_countdown(remaining_time_seconds) {
    const remaining_minutes = Math.trunc(remaining_time_seconds / 60).toString();
    const remaining_seconds = Math.trunc(remaining_time_seconds % 60).toString();
    guide_h1.innerText = `WARM UP ${remaining_minutes.padStart(2, "0")}:${remaining_seconds.padStart(2, "0")}`;
}

export function start_warmup(duration_minutes = 15) {
    let remaining_time_seconds = duration_minutes * 60;
    update_countdown(remaining_time_seconds);
    const warm_up_countdown = setInterval(() => {
        remaining_time_seconds--;
        update_countdown(remaining_time_seconds);

        if (remaining_time_seconds <= 0) {
            clearInterval(warm_up_countdown);
        }
    }, 1000);
}