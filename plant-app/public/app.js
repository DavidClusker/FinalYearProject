// Get elements from the HTML page
const form = document.querySelector('#plant-form');
const list = document.querySelector('#plants');
const search = document.querySelector('#search');
const status = document.querySelector('#status');

// Define plant form fields
const fields = {
    common_name: 'Common name',
    scientific_name: 'Scientific name',
    description: 'Description',
    history: 'History',
    uses: 'Uses',
    growing_guide: 'Growing guide'
};


// 1. CREATE THE FORM FIELDS
for (const [name, label] of Object.entries(fields)) {

    const wrap = document.createElement('div');
    wrap.className = 'col-md-6';

    const l = document.createElement('label');
    l.htmlFor = name;
    l.textContent = label;

    const input = document.createElement(
        name.endsWith('_name') ? 'input' : 'textarea'
    );

    input.id = name;
    input.name = name;
    input.className = 'form-control';
    input.required = name.endsWith('_name');

    wrap.append(l, input);

    document.querySelector('#fields').append(wrap);
}


// 2. SEND REQUESTS TO THE BACKEND
async function request(url, options) {

    const response = await fetch(url, options);

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error || 'Request failed'
        );
    }

    return data;
}

// 3. RESET THE FORM
function resetForm() {

    form.reset();

    form.elements.id.value = '';

    document.querySelector('#form-title')
        .textContent = 'Add a plant';
}

// 4. RETRIEVE AND DISPLAY PLANTS
async function loadPlants() {

    try {

        const plants = await request(
            '/api/plants?q=' +
            encodeURIComponent(search.value)
        );

        // Clear the existing plant list
        list.replaceChildren();

        // Display a message if no plants exist
        if (!plants.length) {

            list.textContent =
                'No plants found. Add a plant to get started.';
        }

        // Create a card for every plant
        for (const plant of plants) {

            const col = document.createElement('div');
            col.className = 'col-md-6';

            const card = document.createElement('article');
            card.className = 'card p-3';

            // Common name
            const title = document.createElement('h3');
            title.textContent = plant.common_name;

            // Scientific name
            const scientific = document.createElement('em');
            scientific.textContent = plant.scientific_name;

            card.append(title, scientific);

            // Additional plant information
            for (const key of [
                'description',
                'history',
                'uses',
                'growing_guide'
            ]) {

                const p = document.createElement('p');

                p.textContent =
                    fields[key] + ': ' +
                    (plant[key] || 'Not recorded');

                card.append(p);
            }

            // 5. EDIT BUTTON
            const edit = document.createElement('button');

            edit.className = 'btn btn-outline-success mb-2';
            edit.textContent = 'Edit';

            edit.onclick = () => {

                // Fill the form with existing data
                for (const key of Object.keys(fields)) {

                    form.elements[key].value = plant[key];
                }

                form.elements.id.value = plant.id;

                document.querySelector('#form-title')
                    .textContent = 'Edit plant';

                form.scrollIntoView();
            };

            // 6. DELETE BUTTON
            const del = document.createElement('button');

            del.className = 'btn btn-outline-danger';
            del.textContent = 'Delete';

            del.onclick = async () => {

                if (!confirm(
                    'Delete ' + plant.common_name + '?'
                )) {
                    return;
                }

                try {

                    await request(
                        '/api/plants/' + plant.id,
                        { method: 'DELETE' }
                    );

                    if (
                        form.elements.id.value ===
                        String(plant.id)
                    ) {
                        resetForm();
                    }

                    status.textContent = 'Plant deleted.';

                    await loadPlants();

                } catch (e) {

                    status.textContent = e.message;
                }
            };

            // Add the buttons and display the card
            card.append(edit, del);
            col.append(card);
            list.append(col);
        }

    } catch (e) {

        status.textContent = e.message;
    }
}

// 7. ADD OR UPDATE A PLANT
form.addEventListener('submit', async e => {

    // Prevent the page from refreshing
    e.preventDefault();

    // Collect the information from the form
    const data = Object.fromEntries(
        new FormData(form)
    );

    const id = data.id;

    delete data.id;

    try {

        await request(

            '/api/plants' + (id ? '/' + id : ''),

            {
                method: id ? 'PUT' : 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(data)
            }
        );

        resetForm();

        status.textContent = 'Plant saved.';

        await loadPlants();

    } catch (e) {

        status.textContent = e.message;
    }
});
// 8. SEARCH AND CLEAR FORM
search.addEventListener('input', loadPlants);

document.querySelector('#cancel').onclick = resetForm;

// 9. LOAD PLANTS WHEN THE PAGE OPENS
loadPlants();