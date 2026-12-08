// TP3 - Carte choroplèthe des tonnages de DEEE en déchèterie (ADEME)

const width = 700,
      height = 650;

// 1. Fond de carte
let svg = d3.select("#carte")
  .append("svg")
  .attr("width", width)
  .attr("height", height);

const projection = d3.geoConicConformal()
  .center([2.454071, 46.279229])
  .scale(2800)
  .translate([width / 2, height / 2]);

let path = d3.geoPath().projection(projection);

let color = d3.scaleQuantize()
  .range(["#edf8e9", "#bae4b3", "#74c476", "#31a354", "#006d2c"]);

let tooltip = d3.select("body").append("div").attr("class", "tooltip");

const annees = ["2009", "2011", "2013", "2015", "2017", "2019", "2021"];
let anneeChoisie = "2009";
let json; // GeoJSON gardé en mémoire pour drawMap

// 2. Chargement des données
d3.csv("dechets-decheteries.csv").then(function (data) {
  // On ne garde que les DEEE (toutes les années)
  var cleanData = data.filter(function (row) {
    return row.L_TYP_REG_DECHET === "DEEE";
  });

  // 3. Typage numérique
  cleanData.forEach(function (row) {
    row.TONNAGE_T = parseFloat(row.TONNAGE_T);
  });

  // 4. Domaine de couleur calculé à partir des données
  color.domain(d3.extent(cleanData, function (row) { return row.TONNAGE_T; }));

  d3.json("departements-version-simplifiee.geojson").then(function (geojson) {
    json = geojson;

    // 6. Pour chaque département : un dictionnaire année -> tonnage
    // (dans le CSV, le code département est dans la colonne C_DEPT)
    for (var j = 0; j < json.features.length; j++) {
      var codeDept = json.features[j].properties.code;
      json.features[j].properties.valeursParAnnee = {};

      cleanData.forEach(function (row) {
        if (row.C_DEPT === codeDept) {
          json.features[j].properties.valeursParAnnee[row.ANNEE] = row.TONNAGE_T;
        }
      });
    }

    svg.selectAll("path")
      .data(json.features)
      .join("path")
      .attr("d", path)
      .style("stroke", "white")
      // 5. Tooltip
      .on("mouseover", function (event, d) {
        tooltip.style("opacity", 1)
          .html("<strong>" + d.properties.nom + "</strong> : "
                + d.properties.valeursParAnnee[anneeChoisie] + " t");
      })
      .on("mousemove", function (event) {
        tooltip.style("left", (event.pageX + 10) + "px")
               .style("top", (event.pageY - 15) + "px");
      })
      .on("mouseout", function () {
        tooltip.style("opacity", 0);
      });

    drawMap(anneeChoisie);
  });
});

// 7. Fonction de mise à jour
function drawMap(annee) {
  anneeChoisie = annee;

  svg.selectAll("path")
    .data(json.features)
    .join("path")
    .transition()
    .duration(400)
    .style("fill", function (d) {
      var val = d.properties.valeursParAnnee[annee];
      return val ? color(val) : "#eee";
    });
}

// 8. Slider
d3.select("#slider").on("input", function () {
  const annee = annees[this.value];
  d3.select("#annee-label").text(annee);
  drawMap(annee);
});
