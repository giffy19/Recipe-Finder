const searchBtn = document.getElementById("search-btn");
const searchInput = document.getElementById("search-input");
const categorySelect = document.getElementById("category-select");
const areaSelect = document.getElementById("area-select");
const recipesDiv = document.getElementById("recipes");
const modalBody = document.getElementById("modal-body");
const pagination = document.getElementById("pagination");
const recipeModal = new bootstrap.Modal(document.getElementById("recipeModal"));
const toggleModeBtn = document.getElementById("toggle-mode");
const viewFavoritesBtn = document.getElementById("view-favorites");

let allMeals = [];
let currentPage = 1;
const itemsPerPage = 6;

// Initialize categories and areas
fetch('https://www.themealdb.com/api/json/v1/1/list.php?c=list')
  .then(res => res.json())
  .then(data => {
    data.meals.forEach(cat => {
      categorySelect.innerHTML += `<option value="${cat.strCategory}">${cat.strCategory}</option>`;
    });
  });

fetch('https://www.themealdb.com/api/json/v1/1/list.php?a=list')
  .then(res => res.json())
  .then(data => {
    data.meals.forEach(area => {
      areaSelect.innerHTML += `<option value="${area.strArea}">${area.strArea}</option>`;
    });
  });

// Search button
searchBtn.addEventListener("click", () => {
  currentPage = 1;
  fetchRecipes();
});

// Fetch recipes
function fetchRecipes() {
  const query = searchInput.value.trim();
  const category = categorySelect.value;
  const area = areaSelect.value;

  let url = `https://www.themealdb.com/api/json/v1/1/search.php?s=${query}`;
  recipesDiv.innerHTML = `<p class="text-center">Loading...</p>`;
  
  fetch(url)
    .then(res => res.json())
    .then(data => {
      if(data.meals) {
        allMeals = data.meals.filter(meal => {
          return (category === "" || meal.strCategory === category) &&
                 (area === "" || meal.strArea === area);
        });
        if(allMeals.length) {
          renderPage();
          renderPagination();
        } else {
          recipesDiv.innerHTML = `<p class="text-center">No recipes found for selected filters.</p>`;
          pagination.innerHTML = "";
        }
      } else {
        recipesDiv.innerHTML = `<p class="text-center">No recipes found.</p>`;
        pagination.innerHTML = "";
      }
    });
}

// Render recipes page
function renderPage() {
  recipesDiv.innerHTML = "";
  const start = (currentPage - 1) * itemsPerPage;
  const pageMeals = allMeals.slice(start, start + itemsPerPage);

  pageMeals.forEach(meal => {
    const col = document.createElement("div");
    col.classList.add("col-md-4");
    col.innerHTML = `
      <div class="card h-100">
        <img src="${meal.strMealThumb}" class="card-img-top" alt="${meal.strMeal}">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${meal.strMeal}</h5>
          <p class="card-text">${meal.strArea} | ${meal.strCategory}</p>
          <button class="btn btn-primary mt-auto" onclick="showDetails(${meal.idMeal})">View Recipe</button>
          <button class="btn btn-warning favorite-btn" onclick="toggleFavorite(${meal.idMeal})">❤️ Favorite</button>
        </div>
      </div>
    `;
    recipesDiv.appendChild(col);
  });
}

// Pagination
function renderPagination() {
  const totalPages = Math.ceil(allMeals.length / itemsPerPage);
  pagination.innerHTML = "";
  for(let i=1; i<=totalPages; i++) {
    const li = document.createElement("li");
    li.classList.add("page-item", i===currentPage ? "active" : "");
    li.innerHTML = `<a class="page-link" href="#">${i}</a>`;
    li.onclick = (e) => {
      e.preventDefault();
      currentPage = i;
      renderPage();
      renderPagination();
    };
    pagination.appendChild(li);
  }
}

// Recipe details
function showDetails(id) {
  fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`)
    .then(res => res.json())
    .then(data => {
      const meal = data.meals[0];
      modalBody.innerHTML = `
        <h3>${meal.strMeal}</h3>
        <p><strong>Category:</strong> ${meal.strCategory}</p>
        <p><strong>Area:</strong> ${meal.strArea}</p>
        <img src="${meal.strMealThumb}" class="img-fluid mb-3" alt="${meal.strMeal}">
        <h5>Ingredients:</h5>
        <ul>
          ${getIngredientsList(meal).map(ing => `<li>${ing}</li>`).join('')}
        </ul>
        <h5>Instructions:</h5>
        <p id="instructions-text">${meal.strInstructions}</p>
        <button class="btn btn-success my-2" id="read-btn">🔊 Read Instructions</button>
        <button class="btn btn-danger my-2" id="stop-btn">⏹ Stop Reading</button>
        ${meal.strYoutube ? `<p><a href="${meal.strYoutube}" target="_blank">Watch Video Tutorial</a></p>` : ''}
      `;
      recipeModal.show();
    });
}

function getIngredientsList(meal) {
  const ingredients = [];
  for(let i=1; i<=20; i++) {
    const ingredient = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if(ingredient && ingredient.trim() !== "") {
      ingredients.push(`${ingredient} - ${measure}`);
    }
  }
  return ingredients;
}

// Favorites
function toggleFavorite(id) {
  let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
  if(favorites.includes(id)) {
    favorites = favorites.filter(fav => fav !== id);
    alert("Removed from favorites!");
  } else {
    favorites.push(id);
    alert("Added to favorites!");
  }
  localStorage.setItem("favorites", JSON.stringify(favorites));
}

// View Favorites
viewFavoritesBtn.addEventListener("click", () => {
  const favorites = JSON.parse(localStorage.getItem("favorites")) || [];
  if(favorites.length === 0) {
    recipesDiv.innerHTML = `<p class="text-center">No favorites added yet.</p>`;
    pagination.innerHTML = "";
    return;
  }
  allMeals = [];
  Promise.all(favorites.map(id => fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`).then(res => res.json())))
    .then(results => {
      allMeals = results.map(r => r.meals[0]);
      currentPage = 1;
      renderPage();
      renderPagination();
    });
});

// Dark/Light Mode
toggleModeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  document.body.classList.toggle("light-mode");
});

// Voice Reading
document.addEventListener("click", function(e) {
  if(e.target && e.target.id === "read-btn") {
    const text = document.getElementById("instructions-text").innerText;
    if('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    } else {
      alert("Sorry, your browser does not support voice reading.");
    }
  }
  if(e.target && e.target.id === "stop-btn") {
    window.speechSynthesis.cancel();
  }
});
