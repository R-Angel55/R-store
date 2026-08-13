const button = document.querySelector("#themeButton");
const title = document.querySelector(".tittles-text");
const body = document.querySelector("body");

let darkMode = false;

button.addEventListener("click", function () {

    darkMode = !darkMode;

    if (darkMode) {
        body.style.backgroundColor = "#1b1b1b";
        body.style.color = "white";
        title.textContent = "Dark Mode Enabled";
        button.textContent = "Light Mode";
    } else {
        body.style.backgroundColor = "#507ab4";
        body.style.color = "black";
        title.textContent = "Welcome to RStore";
        button.textContent = "Dark Mode";
    }

});