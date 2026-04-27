# 🛰️ AI-Driven Spatio-Temporal Change Detection in India

> An advanced AI-powered framework integrating **Computer Vision** and **Large Language Models (LLMs)** for scalable, interpretable geospatial monitoring across India.

---


---

## 📌 Abstract

Understanding spatio-temporal changes in land cover and human activity is essential for sustainable development, disaster management, and environmental protection. In India, rapid urbanization, agricultural shifts, and coastal transformations create significant challenges for monitoring vegetation dynamics, human settlements, and land–ocean boundaries.

This project develops an advanced framework that integrates **computer vision techniques** with **large language models (LLMs)** to deliver accurate, interpretable insights for geospatial monitoring — contributing to:

| SDG | Goal |
|-----|------|
| 🏙️ SDG 11 | Sustainable Cities and Communities |
| 🌍 SDG 13 | Climate Action |
| 🌊 SDG 14 | Life Below Water |
| 🌿 SDG 15 | Life on Land |

---

## 🔍 Problem Statement

Current geospatial analysis methods are:
- **Inefficient** at scale across Pan-India geographies
- **Lacking contextual reasoning** for complex pattern interpretation
- **Siloed** — each study focuses on only one domain (urban *or* vegetation *or* coastline)
- **Stopping at maps/metrics** without generating human-readable policy insights

This project bridges those gaps with a unified, interpretable, and scalable AI system.

---

## 🎯 Objectives

- ✅ Design a unified AI framework integrating **Computer Vision + LLMs** for Pan-India geospatial monitoring
- ✅ Build deep learning models for **fine-grained satellite image segmentation** (vegetation, urban, coastline)
- ✅ Implement **LLM-driven reasoning** to contextualize extracted geospatial features into human-readable narratives
- ✅ Evaluate against traditional remote sensing using metrics: **IoU, F1-Score, Precision, Recall**
- ✅ Validate contribution toward **UN Sustainable Development Goals (SDGs)**

---

## 🏗️ System Architecture

```
┌─────────────────┐     ┌────────────────┐     ┌──────────────────────┐
│  DATA ACQUISITION│────▶│  PREPROCESSING │────▶│   FEATURE EXTRACTION │
│                 │     │                │     │                      │
│ • Satellite     │     │ • Data Cleaning │     │ • Extract Vegetation │
│ • Aerial/Drone  │     │ • Geo-reference │     │ • Extract Settlements│
│ • Historical    │     │ • Normalization │     │ • Extract Land-Ocean │
│   Maps          │     │                │     │   Boundaries         │
└─────────────────┘     └────────────────┘     └──────────┬───────────┘
                                                           │
                                                           ▼
┌──────────────────────┐     ┌────────────────────────────────────────┐
│ VISUALIZATION &      │◀────│         CHANGE DETECTION               │
│ REPORTING            │     │                                        │
│                      │     │ • Spatio-temporal Analysis             │
│ • Generate Maps      │     │ • Detect Δ Vegetation                 │
│ • Change Reports     │     │ • Detect Δ Settlements                 │
│ • User Dashboard     │     │ • Detect Δ Land-Ocean Boundary         │
└──────────┬───────────┘     └────────────────────────────────────────┘
           │
           ▼
┌──────────────────────┐
│  ANALYSIS &          │
│  INTERPRETATION      │
│  (LLM Layer)         │
│                      │
│ • Generate Summaries │
│ • Contextual Captions│
│ • LLM Model Feedback │
└──────────────────────┘
```

> The pipeline begins with multi-source **Data Acquisition** → **Preprocessing** (cleaning, georeferencing, normalization) → **Feature Extraction** via computer vision → **Change Detection** through spatiotemporal analysis → **LLM-powered Analysis & Narration** → **Visualization & Reporting**.

---

## 🧠 Methodology

### Deep Learning Techniques

| Technique | Description |
|-----------|-------------|
| **U-Net & Variants** | Encoder-decoder CNNs for pixel-wise segmentation; used for binary change detection in bi-temporal satellite images |
| **Siamese CNNs** | Twin CNN branches processing pre/post-change images; detects changes by comparing feature embeddings |
| **STANet** | Spatial-Temporal Attention Networks with attention mechanisms to focus on relevant regions and temporal differences |
| **RSGPT** | Remote sensing vision-language model for caption generation and satellite imagery understanding |

### Tools & Frameworks

```
Language    : Python
DL Framework: PyTorch
CV Library  : OpenCV + Albumentations
Visualization: Matplotlib, Seaborn / Plotly
Notebooks   : Jupyter Notebooks / VS Code
Platform    : Google Earth Engine
UI          : Streamlit / FastAPI + React
```

---

## 📦 Datasets

| Dataset | Description |
|---------|-------------|
| **LEVIR-CC** | Large-scale building change detection with bi-temporal high-resolution satellite images and annotated change masks |
| **S2Looking** | Multi-temporal Sentinel-2 images for urban and rural change detection (vegetation + settlements) |
| **CDD** | Multi-temporal aerial images with pixel-level annotations for land cover changes (urban expansion, deforestation) |

---

## 🚀 Expected Outcomes

### Functional Prototype
- **Bi-temporal Image Change Detection Module** — deep learning model (U-Net / STANet) generating pixel-wise change masks
- **Caption Generation Module** — fine-tuned LLM (GPT-2 / vision-language model) producing natural language change descriptions
- **User Interface** — interactive dashboard for uploading image pairs, viewing change maps, and reading generated captions

### Performance Metrics

| Metric | Description |
|--------|-------------|
| **IoU** | Intersection over Union — measures overlap of predicted vs. ground truth change regions |
| **F1-Score** | Harmonic mean of Precision & Recall — balanced accuracy for imbalanced datasets |
| **Precision** | Correctly predicted change pixels / all pixels predicted as change |
| **Recall** | Correctly predicted change pixels / all actual change pixels |

---

## 🌍 Application Domains

| Domain | Use Case |
|--------|----------|
| 🏙️ **Urban Planning & Smart Cities** | Monitor informal settlement growth, track land-use change |
| 🌾 **Agriculture** | Track crop health, detect farming practice shifts, assess weather impact |
| 🌊 **Disaster Management** | Assess risk in flood/cyclone-prone regions in real time |
| 🌿 **Climate Studies** | Analyse long-term vegetation loss and coastline changes |
| 🐟 **Coastal Conservation** | Map mangrove ecosystems, quantify coastal erosion, track port development |

---

## 🔬 How It Differs from Existing Work

Most existing studies either:
1. Analyse a **single theme** (only shoreline / only urban / only vegetation), OR
2. **Stop at maps and metrics** without generating interpretable narratives

This framework:
- ✨ **Unifies three domains** (vegetation + settlements + coastline) in one scalable Pan-India pipeline
- ✨ Uses **modern vision models** (U-Net variants, Siamese CNNs, Transformer-based CD) for precise change masks
- ✨ Feeds structured change facts into an **LLM** to generate contextual narratives (impacts, likely drivers, SDG relevance)
- ✨ Pairs **visual explainability** (saliency/attention overlays) with **textual justifications** — addressing a key gap noted across all reviewed papers

---

## 📅 Project Timeline

```
Week  1─2  │██░░░░░░░░░░░░│  Phase 1: Literature Survey & Problem Finalization
Week  3─6  │░░████░░░░░░░░│  Phase 2: Design & Methodology Development
Week  7─14 │░░░░████████░░│  Phase 3: Implementation & Testing
Week 11─14 │░░░░░░░░░░████│  Phase 4: Evaluation & Documentation
```

| Phase | Duration | Deliverables |
|-------|----------|--------------|
| Literature Survey & Problem Finalization | 2 weeks | Survey report with finalized problem statement |
| Design & Methodology Development | 4 weeks | System design document & methodology blueprint |
| Implementation & Testing | 8 weeks | Working prototype with initial results |
| Evaluation & Documentation | 4 weeks | Final report with results & future scope |

---

## 💻 Resources Required

### Software
- Python (NumPy, Pandas, OpenCV, Albumentations)
- PyTorch / TensorFlow
- Google Earth Engine
- QGIS / ArcGIS
- Matplotlib, Seaborn, Plotly

### Hardware
- GPU infrastructure (NVIDIA Tesla / RTX series) or TPU access
- High-capacity storage (multi-terabyte) for satellite image datasets

### Estimated Budget

| Item | Amount (₹) |
|------|------------|
| Printing / Stationery | 2,500 |
| Miscellaneous | 2,500 |
| **Total** | **5,000** |

---

## 📚 Key References

1. Yadav et al. — *Automatic Detection and Analysis of Shoreline Change Rate at Maravanthe Coast, India* (Marine Geodesy, 2024)
2. Liu et al. — *A Review of Deep-Learning Methods for Change Detection in Multispectral RS Images* (Remote Sensing, 2023)
3. Zhang et al. — *TUNetCD: A Transformer-based Multiscale Difference-Enhancement U-shaped Network* (2022)
4. Kim et al. — *Shoreline Change Analysis with Deep Learning Semantic Segmentation* (ScienceDirect, 2024)
5. Munafò et al. — *Revolutionizing Urban Mapping: Deep Learning & Data Fusion* (Nature, 2024)

> Full reference list available in the project synopsis document.

---

## 🤝 Acknowledgements

This project is being developed under the guidance of **Apeksha K Gowda**, Assistant Professor, Department of AIML, Dayananda Sagar College of Engineering, Bengaluru — an autonomous institute affiliated to VTU, Belagavi; approved by AICTE and UGC; accredited by NAAC with 'A' grade.

---

*Department of Artificial Intelligence & Machine Learning | DSCE, Bengaluru – 560 111*