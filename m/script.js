
// ============================================
// MONSOONPATH - FLOOD-AWARE ROUTE ASSISTANT
// ============================================

// 1. API KEY
// Generate a NEW key and paste it here.
// Do not share this key publicly.
const API_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjdkMmI3Zjk5ZDI1NDQxYTFiNWZhMDk2NTc5NzA0MmRiIiwiaCI6Im11cm11cjY0In0=";


// 2. INITIALIZE MAP
const map = L.map("map").setView([12.9141, 74.8560], 13);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);


// 3. VARIABLES
let sourceCoords = null;
let destinationCoords = null;

let sourceMarker = null;
let destinationMarker = null;

let routeLayers = [];
let floodLayers = [];

let floodEnabled = false;
let requestController = null;


// 4. PREDEFINED MANGALURU LOCATIONS
const places = [
    "Hampankatta, Mangaluru",
    "AJ Institute of Engineering and Technology, Mangaluru",
    "State Bank, Mangaluru",
    "Mangaluru Central Railway Station",
    "Mangaluru International Airport",
    "Lalbagh, Mangaluru",
    "Kankanady, Mangaluru",
    "Kadri, Mangaluru",
    "Bejai, Mangaluru",
    "Surathkal, Mangaluru",
    "Pumpwell, Mangaluru",
    "Mangaluru City Centre"
];


// 5. DROPDOWN FUNCTIONS

function togglePlaces(field) {

    const list = document.getElementById(field + "-list");
    const input = document.getElementById(field);

    document.querySelectorAll(".suggestions").forEach(item => {
        if (item !== list) {
            item.style.display = "none";
        }
    });

    if (list.style.display === "block") {
        list.style.display = "none";
    } else {
        showPlaces(field, input.value);
    }
}


function showPlaces(field, search = "") {

    const list = document.getElementById(field + "-list");

    list.innerHTML = "";

    const filtered = places.filter(place =>
        place.toLowerCase().includes(search.toLowerCase())
    );

    filtered.forEach(place => {

        const item = document.createElement("div");

        item.textContent = place;

        item.addEventListener("click", function () {

            document.getElementById(field).value = place;

            list.style.display = "none";

            // A changed location must be searched again.
            if (field === "source") {
                sourceCoords = null;
            } else {
                destinationCoords = null;
            }

        });

        list.appendChild(item);
    });

    list.style.display = filtered.length ? "block" : "none";
}


// Filter suggestions while typing
["source", "destination"].forEach(field => {

    document.getElementById(field).addEventListener("input", function () {

        if (field === "source") {
            sourceCoords = null;
        } else {
            destinationCoords = null;
        }

        showPlaces(field, this.value);

    });

});


// Close dropdown when clicking outside
document.addEventListener("click", function (event) {

    if (!event.target.closest(".location-input")) {

        document.querySelectorAll(".suggestions").forEach(list => {
            list.style.display = "none";
        });

    }

});


// 6. SIMULATED FLOOD LOCATIONS
// These are demonstration locations, not live flood reports.

const floodCenters = [
    [12.9200, 74.8600],
    [12.9150, 74.8500],
    [12.9250, 74.8500]
];

const floodRadius = 100;


// 7. CREATE FLOOD POLYGONS

function createFloodPolygons() {

    return floodCenters.map(center => {

        return turf.circle(
            [center[1], center[0]],
            floodRadius / 1000,
            {
                steps: 64,
                units: "kilometers"
            }
        );

    });

}


// 8. DISPLAY FLOOD AREAS

function showFloodAreas() {

    hideFloodAreas();

    const polygons = createFloodPolygons();

    polygons.forEach(polygon => {

        const layer = L.geoJSON(polygon, {

            style: {
                color: "red",
                fillColor: "red",
                fillOpacity: 0.35,
                weight: 2
            }

        }).addTo(map);

        layer.bindPopup("Simulated Flood-Prone Area");

        floodLayers.push(layer);

    });

}


// 9. REMOVE FLOOD AREAS

function hideFloodAreas() {

    floodLayers.forEach(layer => {
        map.removeLayer(layer);
    });

    floodLayers = [];

}


// 10. FLOOD SIMULATION BUTTON

function toggleFlood() {

    floodEnabled = !floodEnabled;

    const button = document.getElementById("floodBtn");

    if (floodEnabled) {

        showFloodAreas();

        button.innerText = "Simulate Flood: ON";

        setStatus("Flood simulation activated.");

    } else {

        hideFloodAreas();

        button.innerText = "Simulate Flood: OFF";

        setStatus("Flood simulation deactivated.");

    }

    if (sourceCoords && destinationCoords) {
        findRoutes();
    }

}


// 11. LOCATION SEARCH


// 11. LOCATION SEARCH


async function searchLocation(place) {

    const normalized = place.toLowerCase();

    let searchQueries = [place];

    // AJ Institute has a longer OpenStreetMap listing.
    if (normalized.includes("aj institute") ||
        normalized.includes("aj engineering")) {

        searchQueries = [
            "A J Engineering College Campus, Nagabrahmasthana Road, Kalpane, Kodikal, Mangaluru, Karnataka, India",
            "AJ Institute of Engineering and Technology, Kodikal, Mangaluru, Karnataka, India"
        ];
    }

    // Try each search query.
    for (const query of searchQueries) {

        const params = new URLSearchParams({
            format: "jsonv2",
            limit: "1",
            countrycodes: "in",
            q: query
        });

        const url =
            "https://nominatim.openstreetmap.org/search?" +
            params.toString();

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("OpenStreetMap search failed.");
        }

        const results = await response.json();

        if (results.length > 0) {

            return {
                lat: Number(results[0].lat),
                lng: Number(results[0].lon),
                name: results[0].display_name
            };
        }

        await new Promise(resolve => setTimeout(resolve, 1100));
    }

    throw new Error("Location not found: " + place);
}

// 12. UPDATE MARKERS

function updateMarkers() {

    if (sourceMarker) {
        map.removeLayer(sourceMarker);
    }

    if (destinationMarker) {
        map.removeLayer(destinationMarker);
    }

    sourceMarker = L.marker(sourceCoords)
        .addTo(map)
        .bindPopup("Starting Location");

    destinationMarker = L.marker(destinationCoords)
        .addTo(map)
        .bindPopup("Destination");

}


// 13. FLOOD GEOMETRY

function getFloodGeometry() {

    const polygons = createFloodPolygons();

    return {
        type: "MultiPolygon",

        coordinates: polygons.map(polygon =>
            polygon.geometry.coordinates
        )
    };

}


// 14. REQUEST ROUTES FROM OPENROUTESERVICE

async function requestRoutes(mode, avoidFlood = false, signal) {

    const url =
    "https://api.heigit.org/openrouteservice/v2/directions/" +
    mode + "/geojson";


    const body = {

        coordinates: [
            [sourceCoords.lng, sourceCoords.lat],
            [destinationCoords.lng, destinationCoords.lat]
        ],

        alternative_routes: {
            target_count: 3,
            weight_factor: 1.6,
            share_factor: 0.6
        }

    };

    if (avoidFlood) {

        body.options = {
            avoid_polygons: getFloodGeometry()
        };

    }

    const response = await fetch(url, {

        method: "POST",

        headers: {
            "Authorization": API_KEY,
            "Content-Type": "application/json"
        },

        signal: signal,

        body: JSON.stringify(body)

    });

    if (!response.ok) {

        const errorText = await response.text();

        throw new Error(
            "Routing API error " +
            response.status + ": " + errorText
        );

    }

    const data = await response.json();

    if (!data.features || !data.features.length) {
        throw new Error("No routes available.");
    }

    return data.features;

}


// 15. CHECK FLOOD RISK

function checkFloodRisk(route) {

    if (!floodEnabled) {
        return false;
    }

    const polygons = createFloodPolygons();

    return polygons.some(polygon => {

        return turf.booleanIntersects(route, polygon);

    });

}


// 16. CLEAR OLD ROUTES

function clearRoutes() {

    routeLayers.forEach(layer => {
        map.removeLayer(layer);
    });

    routeLayers = [];

    document.getElementById("route-results").innerHTML = "";

}


// 17. DISPLAY ROUTE INFORMATION

function displayRouteCards(routes, recommendedIndex) {

    const container = document.getElementById("route-results");

    container.innerHTML = "";

    routes.forEach((route, index) => {

        const summary = route.properties.summary;

        const distance = (summary.distance / 1000).toFixed(2);

        const duration = Math.round(summary.duration / 60);

        const isUnsafe = checkFloodRisk(route);

        const isRecommended = index === recommendedIndex;

        const card = document.createElement("div");

        card.className =
            "route-card " +
            (isUnsafe ? "unsafe" : "safe") +
            (isRecommended ? " recommended" : "");

        let status;

        if (isRecommended) {

            status = "Safest recommended route";

        } else if (isUnsafe) {

            status = "Flood-zone intersection detected";

        } else {

            status = "No simulated flood intersection detected";

        }

        const heading = document.createElement("h3");
        heading.textContent = "Route " + (index + 1);

        const distanceText = document.createElement("p");
        distanceText.textContent = "Distance: " + distance + " km";

        const durationText = document.createElement("p");
        durationText.textContent = "Estimated time: " + duration + " minutes";

        const statusText = document.createElement("p");
        statusText.className = "route-label";
        statusText.textContent = status;

        card.appendChild(heading);
        card.appendChild(distanceText);
        card.appendChild(durationText);
        card.appendChild(statusText);

        if (isRecommended) {

            const note = document.createElement("p");

            note.textContent =
                "Recommended based on available flood-zone data.";

            card.appendChild(note);

        }

        container.appendChild(card);

    });

}


// 18. DRAW ROUTES ON MAP

function drawRoutes(routes, recommendedIndex) {

    clearRoutes();

    routes.forEach((route, index) => {

        const isUnsafe = checkFloodRisk(route);

        let routeColor = "blue";

        if (index === recommendedIndex) {

            routeColor = "green";

        } else if (isUnsafe) {

            routeColor = "orange";

        }

        const layer = L.geoJSON(route, {

            style: {
                color: routeColor,
                weight: index === recommendedIndex ? 7 : 4,
                opacity: 0.85
            }

        }).addTo(map);

        layer.bindPopup(
            "Route " + (index + 1) +
            (index === recommendedIndex ? " - Recommended" : "")
        );

        routeLayers.push(layer);

    });

    const allLayers = L.featureGroup([
        ...routeLayers,
        sourceMarker,
        destinationMarker
    ]);

    map.fitBounds(allLayers.getBounds(), {
        padding: [30, 30]
    });

}


// 19. FIND ROUTES

async function findRoutes() {

    const sourceInput =
        document.getElementById("source").value.trim();

    const destinationInput =
        document.getElementById("destination").value.trim();

    const mode =
        document.getElementById("travelMode").value;

    if (!sourceInput || !destinationInput) {

        alert("Enter both starting location and destination.");

        return;

    }

    if (
        !API_KEY ||
        API_KEY === "PASTE_YOUR_NEW_API_KEY_HERE"
    ) {

        alert("Please add your new OpenRouteService API key in script.js.");

        return;

    }

    if (requestController) {
        requestController.abort();
    }

    const controller = new AbortController();

    requestController = controller;

    const findButton = document.getElementById("findBtn");

    findButton.disabled = true;

    try {

        setStatus("Searching for locations...");

        // Use existing coordinates if selected by GPS.
        // Otherwise, search the typed location.

        if (!sourceCoords) {

            const start = await searchLocation(sourceInput);

            if (controller.signal.aborted) return;

            sourceCoords = L.latLng(start.lat, start.lng);

        }

        if (!destinationCoords) {

            const end = await searchLocation(destinationInput);

            if (controller.signal.aborted) return;

            destinationCoords = L.latLng(end.lat, end.lng);

        }

        updateMarkers();

        setStatus("Calculating available routes...");

        let routes = await requestRoutes(
            mode,
            false,
            controller.signal
        );

        if (controller.signal.aborted) return;

        let safeRoutes = routes.filter(
            route => !checkFloodRisk(route)
        );

        // If all original routes intersect flood zones,
        // request routes avoiding the simulated flood polygons.

        if (floodEnabled && safeRoutes.length === 0) {

            setStatus("Flood risk detected. Finding alternative routes...");

            try {

                const avoidedRoutes = await requestRoutes(
                    mode,
                    true,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                const newSafeRoutes = avoidedRoutes.filter(
                    route => !checkFloodRisk(route)
                );

                if (newSafeRoutes.length > 0) {

                    routes = newSafeRoutes;

                    safeRoutes = newSafeRoutes;

                }

            } catch (error) {

                if (error.name === "AbortError") return;

                console.error("Flood avoidance error:", error);

                setStatus(
                    "Could not calculate an avoidance route. Showing original routes."
                );

            }

        }

        if (controller.signal.aborted) return;

        // Select the shortest-duration route
        // among routes without detected flood intersections.

        let recommendedIndex = -1;

        if (safeRoutes.length > 0) {

            const bestRoute = safeRoutes.reduce((best, current) => {

                return current.properties.summary.duration <
                    best.properties.summary.duration
                    ? current
                    : best;

            });

            recommendedIndex = routes.indexOf(bestRoute);

        }

        drawRoutes(routes, recommendedIndex);

        displayRouteCards(routes, recommendedIndex);

        const recommendation =
            document.getElementById("recommendation");

        if (recommendedIndex >= 0) {

            recommendation.innerText =
                "Route " + (recommendedIndex + 1) +
                " is recommended because it has the shortest estimated travel time among the available routes without detected flood-zone intersections.";

            setStatus(
                floodEnabled
                    ? "Flood check completed. A route avoiding the simulated zones was found."
                    : "Walking routes calculated successfully."
            );

        } else {

            recommendation.innerText =
                "Warning: No flood-free route could be verified. Please check local conditions before travelling.";

            setStatus(
                "Warning: No flood-free route was verified."
            );

        }

    } catch (error) {

        if (error.name === "AbortError") return;

        console.error(error);

        setStatus(
            error.message || "Unable to calculate routes."
        );

        sourceCoords = null;
        destinationCoords = null;

    } finally {

        if (requestController === controller) {

            requestController = null;

            findButton.disabled = false;

        }

    }

}


// 20. USE MY LOCATION

function useMyLocation() {

    if (!navigator.geolocation) {

        alert("Your browser does not support location services.");

        return;

    }

    if (requestController) {
        requestController.abort();
        requestController = null;
        document.getElementById("findBtn").disabled = false;
    }

    setStatus("Detecting your current location...");

    navigator.geolocation.getCurrentPosition(

        async function (position) {

            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            sourceCoords = L.latLng(lat, lng);

            try {

                const response = await fetch(
                    "https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=" +
                    lat + "&lon=" + lng
                );

                if (!response.ok) {
                    throw new Error("Address lookup failed");
                }

                const data = await response.json();

                document.getElementById("source").value =
                    data.display_name || "My Current Location";

            } catch (error) {

                // Keep the coordinates even if reverse geocoding fails.
                document.getElementById("source").value =
                    "My Current Location";

            }

            if (sourceMarker) {
                map.removeLayer(sourceMarker);
            }

            sourceMarker = L.marker(sourceCoords)
                .addTo(map)
                .bindPopup("Your Current Location")
                .openPopup();

            map.setView(sourceCoords, 15);

            setStatus(
                "Current location selected. Enter your destination."
            );

        },

        function (error) {

            alert(
                "Unable to detect location. Please allow location permission."
            );

            setStatus("Location access was not available.");

        },

        {
            enableHighAccuracy: true,
            timeout: 10000
        }

    );

}


// 21. STATUS MESSAGE

function setStatus(message) {

    document.getElementById("status").innerText = message;

}


// 22. RESET MAP

function resetMap() {

    if (requestController) {

        requestController.abort();

        requestController = null;

    }

    document.getElementById("findBtn").disabled = false;

    sourceCoords = null;
    destinationCoords = null;

    if (sourceMarker) {
        map.removeLayer(sourceMarker);
    }

    if (destinationMarker) {
        map.removeLayer(destinationMarker);
    }

    sourceMarker = null;
    destinationMarker = null;

    clearRoutes();

    hideFloodAreas();

    document.getElementById("source").value = "";
    document.getElementById("destination").value = "";

    document.getElementById("recommendation").innerText =
        "Select locations to view route recommendations.";

    document.getElementById("floodBtn").innerText =
        "Simulate Flood: OFF";

    floodEnabled = false;

    document.querySelectorAll(".suggestions").forEach(list => {
        list.style.display = "none";
    });

    setStatus(
        "Enter your starting location and destination."
    );

}


// 23. INITIALIZE MAP DISPLAY

setStatus("Enter your starting location and destination.");

setTimeout(() => {
    map.invalidateSize();
}, 300);
