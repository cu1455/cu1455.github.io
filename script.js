const margin = {top: 40, right: 30, bottom: 60, left: 70};
const width = 800 - margin.left - margin.right;
const height = 500 - margin.top - margin.bottom;

const svg = d3.select("#vis-container")
  .append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
  .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

const tooltip = d3.select("body").append("div")
    .attr("class", "tooltip");

const xScale = d3.scaleLinear().range([0, width]);
const yScale = d3.scaleLinear().range([height, 0]);

let chartData = [];
let currentScene = 0;

const getOrigin = (make) => {
    const americanMakes = ["Chevrolet", "Ford", "Dodge", "Chrysler", "GMC", "Buick", "Cadillac", "Jeep", "Lincoln", "Tesla"];
    const japaneseMakes = ["Toyota", "Honda", "Nissan", "Mazda", "Subaru", "Acura", "Lexus", "Infiniti", "Mitsubishi"];
    if (americanMakes.includes(make)) return "American";
    if (japaneseMakes.includes(make)) return "Japanese";
    return "European/Other";
};

const scenes = [
    {
        text: "This chart shows all 2017 car models. Generally, as horsepower increases, fuel efficiency (MPG) decreases, showing a clear trade-off.",
        getAnnotation: () => ({
            note: { label: "The general trend: more power means less efficiency.", title: "Inverse Relationship", wrap: 200 },
            x: xScale(450), y: yScale(40), dy: -50, dx: 50
        })
    },
    {
        text: "Here, American cars are highlighted in blue. They typically cluster in the high-horsepower, lower-MPG area of the chart.",
        getAnnotation: () => ({
            note: { label: "American models often prioritize power over fuel economy.", title: "American Muscle & Trucks", wrap: 200 },
            x: xScale(350), y: yScale(18), dy: -50, dx: 50
        })
    },
    {
        text: "In contrast, Japanese (red) and European/Other (green) cars often show higher fuel efficiency for their horsepower.",
        getAnnotation: () => ({
            note: { label: "Japanese and European models frequently lead in efficiency.", title: "Focus on Efficiency", wrap: 200 },
            x: xScale(180), y: yScale(45), dy: -50, dx: 50
        })
    }
];

function drawChart(data) {
    chartData = data;
    xScale.domain([0, d3.max(chartData, d => d.HP)]).nice();
    yScale.domain([0, d3.max(chartData, d => d.MPG)]).nice();

    svg.append("g").attr("transform", `translate(0,${height})`).call(d3.axisBottom(xScale));
    svg.append("g").call(d3.axisLeft(yScale));

    svg.append("text").attr("class", "axis-label").attr("text-anchor", "end").attr("x", width).attr("y", height + margin.bottom - 10).text("Engine Horsepower (HP)");
    svg.append("text").attr("class", "axis-label").attr("text-anchor", "end").attr("transform", "rotate(-90)").attr("y", -margin.left + 20).attr("x", 0).text("Highway Fuel Efficiency (MPG)");

    svg.selectAll("circle")
        .data(chartData)
        .enter()
        .append("circle")
        .attr("cx", d => xScale(d.HP))
        .attr("cy", d => yScale(d.MPG))
        .attr("r", 5)
        .attr("fill", "#ccc")
        .on("mouseover", function(event, d) {
            tooltip.style("visibility", "visible")
                .html(`<strong>${d.Make}</strong><br>Horsepower: ${d.HP}<br>Highway MPG: ${d.MPG}`);
            d3.select(this)
                .attr("stroke", "black")
                .attr("stroke-width", 2);
        })
        .on("mousemove", function(event) {
            tooltip.style("top", (event.pageY - 10) + "px")
                   .style("left", (event.pageX + 10) + "px");
        })
        .on("mouseout", function() {
            tooltip.style("visibility", "hidden");
            d3.select(this)
                .attr("stroke", "none");
        });
}

function updateScene() {
    const scene = scenes[currentScene];

    d3.select("#narrative-text").text(scene.text);

    d3.select("#prev-btn").property("disabled", currentScene === 0);
    d3.select("#next-btn").property("disabled", currentScene === scenes.length - 1);

    svg.selectAll("circle")
        .transition().duration(800)
        .attr("fill", d => {
            if (currentScene === 0) return "#69b3a2";
            const origin = getOrigin(d.Make);
            if (currentScene === 1) return origin === "American" ? "steelblue" : "#ccc";
            if (currentScene === 2) {
                if (origin === "Japanese") return "firebrick";
                if (origin === "European/Other") return "mediumseagreen";
                return "#ccc";
            }
        })
        .attr("opacity", d => {
            if (currentScene === 0) return 0.7;
            const origin = getOrigin(d.Make);
            if (currentScene === 1) return origin === "American" ? 0.9 : 0.2;
            if (currentScene === 2) return (origin === "Japanese" || origin === "European/Other") ? 0.9 : 0.2;
        });

    svg.selectAll(".annotation-group").remove();

    if (scene.getAnnotation) {
        const annotation = scene.getAnnotation();
        const makeAnnotation = d3.annotation().annotations([annotation]);
        svg.append("g")
           .attr("class", "annotation-group")
           .call(makeAnnotation);
    }
}

d3.select("#next-btn").on("click", () => {
    if (currentScene < scenes.length - 1) {
        currentScene++;
        updateScene();
    }
});

d3.select("#prev-btn").on("click", () => {
    if (currentScene > 0) {
        currentScene--;
        updateScene();
    }
});

d3.csv("data/data.csv").then(data => {
    const filteredData = data.filter(d => d.Year == "2017");
    const cleanedData = filteredData.map(d => ({
        Make: d.Make,
        HP: +d['Engine HP'],
        MPG: +d['highway MPG'],
        Cylinders: +d['Engine Cylinders']
    })).filter(d => d.HP > 0 && d.MPG > 0);

    drawChart(cleanedData);
    updateScene();
}).catch(error => {
    console.error("Error loading the data: " + error);
});