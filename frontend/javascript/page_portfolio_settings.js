//time (ms) without typing after which name and description are saved
const SAVE_DELAY = 400;

const name_input = document.getElementById('name-input');
const description_input = document.getElementById('description-input');

//portfolio shown in the window, as it was saved the last time (a new one has no id until it's created)
let portfolio = { portfolio_id: null, name: '', description: '', icon: null };
let save_timer = null;
let saving = Promise.resolve();

//saves the given changes (name, description or icon), the main window is updated by the app
//those of a new portfolio are only kept until it's created
function save_changes(changes) {
    portfolio = { ...portfolio, ...changes };
    const { portfolio_id, name, description, icon } = portfolio;
    if (portfolio_id === null) return saving;
    saving = saving
        .then(() => window.pywebview.api.save_portfolio(portfolio_id, name, description, icon))
        .catch(error => console.error('Portfolio not saved', error));
    return saving;
}

//an empty name is not saved
function save_texts() {
    clearTimeout(save_timer);
    const name = name_input.value.trim() || portfolio.name;
    const description = description_input.value.trim();
    if (name !== portfolio.name || description !== portfolio.description) save_changes({ name, description });
}

for (const input of [name_input, description_input]) {
    input.addEventListener('input', () => {
        clearTimeout(save_timer);
        save_timer = setTimeout(save_texts, SAVE_DELAY);
    });
    input.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        input.blur();
        if (portfolio.portfolio_id === null) create_portfolio();
    });
    input.addEventListener('blur', () => {
        save_texts();
        name_input.value = portfolio.name;
    });
}

//called by settings_window.js, null removes the icon
async function save_picture(icon) {
    show_profile_picture(icon);
    await save_changes({ icon });
}

const create_btn = document.getElementById('create-portfolio-btn');
async function create_portfolio() {
    if (create_btn.disabled) return;
    save_texts();
    if (!portfolio.name) {
        picture_error.textContent = 'Write a name';
        return;
    }
    create_btn.disabled = true;     //a double click must not create two portfolios
    try {
        await window.pywebview.api.save_portfolio(null, portfolio.name, portfolio.description, portfolio.icon);     //it also closes this window
    } catch (error) {
        console.error('Portfolio not created', error);
        picture_error.textContent = 'Something went wrong, try again';
        create_btn.disabled = false;
    }
}
create_btn.addEventListener('click', create_portfolio);

document.getElementById('delete-portfolio-btn').addEventListener('click', () => {
    document.getElementById('delete-title').textContent = `Delete "${portfolio.name}"?`;
    show_view('delete-view');
});
document.getElementById('confirm-delete-btn').addEventListener('click', async (event) => {
    event.currentTarget.disabled = true;
    await saving;
    await window.pywebview.api.delete_portfolio(portfolio.portfolio_id);     //it also closes this window
});

window.addEventListener('pywebviewready', async () => {
    portfolio = await window.pywebview.api.get_edited_portfolio() ?? portfolio;
    const is_new = portfolio.portfolio_id === null;
    create_btn.classList.toggle('invisible', !is_new);
    document.getElementById('delete-portfolio-btn').classList.toggle('invisible', is_new);
    name_input.value = portfolio.name;
    description_input.value = portfolio.description;
    show_profile_picture(portfolio.icon);
    if (is_new) name_input.focus();
});
