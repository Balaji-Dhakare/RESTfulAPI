const API_URL = "http://127.0.0.1:8002";
let accessToken = null;

const message = document.querySelector("#message");
const productsContainer = document.querySelector("#products");
const productFormCard = document.querySelector("#product-form-card");
const logoutButton = document.querySelector("#logout");
const sessionStatus = document.querySelector("#session-status");

function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = `alert ${isError ? "alert-danger" : "alert-success"}`;
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${response.status})`);
  }
  if (response.status === 204) return null;
  return response.json();
}

function updateSession() {
  const signedIn = Boolean(accessToken);
  productFormCard.classList.toggle("d-none", !signedIn);
  logoutButton.classList.toggle("d-none", !signedIn);
  sessionStatus.textContent = signedIn ? "Signed in" : "Signed out";
}

function renderProducts(products) {
  productsContainer.replaceChildren();
  if (products.length === 0) {
    const empty = document.createElement("p");
    empty.className = "text-secondary";
    empty.textContent = "No products yet.";
    productsContainer.append(empty);
    return;
  }

  for (const product of products) {
    const column = document.createElement("div");
    column.className = "col-md-6 col-lg-4";
    const card = document.createElement("article");
    card.className = "card h-100";
    const body = document.createElement("div");
    body.className = "card-body";
    const title = document.createElement("h2");
    title.className = "h5 card-title";
    title.textContent = product.name;
    const description = document.createElement("p");
    description.className = "card-text";
    description.textContent = product.description;
    const price = document.createElement("p");
    price.className = "mb-1";
    price.textContent = `Price: ${Number(product.price).toFixed(2)}`;
    const quantity = document.createElement("p");
    quantity.className = "text-secondary";
    quantity.textContent = `Quantity: ${product.quantity}`;
    body.append(title, description, price, quantity);

    if (accessToken) {
      const removeButton = document.createElement("button");
      removeButton.className = "btn btn-sm btn-outline-danger";
      removeButton.textContent = "Delete";
      removeButton.addEventListener("click", async () => {
        try {
          await request(`/products/${product.id}`, { method: "DELETE" });
          await loadProducts();
          showMessage("Product deleted.");
        } catch (error) {
          showMessage(error.message, true);
        }
      });
      body.append(removeButton);
    }

    card.append(body);
    column.append(card);
    productsContainer.append(column);
  }
}

async function loadProducts() {
  renderProducts(await request("/products/"));
}

document.querySelector("#account-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData();
  form.set("username", document.querySelector("#email").value);
  form.set("password", document.querySelector("#password").value);
  try {
    const result = await request("/login/", { method: "POST", body: form });
    accessToken = result.access_token;
    updateSession();
    await loadProducts();
    showMessage("Signed in.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.querySelector("#register").addEventListener("click", async () => {
  try {
    await request("/users/", {
      method: "POST",
      body: JSON.stringify({
        email: document.querySelector("#email").value,
        password: document.querySelector("#password").value,
      }),
    });
    showMessage("Account created. Log in to manage products.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.querySelector("#product-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const product = {
    name: document.querySelector("#name").value,
    description: document.querySelector("#description").value,
    price: Number(document.querySelector("#price").value),
    quantity: Number(document.querySelector("#quantity").value),
  };
  try {
    await request("/products/", { method: "POST", body: JSON.stringify(product) });
    event.currentTarget.reset();
    await loadProducts();
    showMessage("Product added.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

logoutButton.addEventListener("click", () => {
  accessToken = null;
  updateSession();
  renderProducts([]);
  loadProducts().catch((error) => showMessage(error.message, true));
});

updateSession();
loadProducts().catch((error) => showMessage(error.message, true));
