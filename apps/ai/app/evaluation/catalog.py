"""60 skills across 8 categories.

Each skill carries two deliberately different vocabularies:
  * TEACH terms: how an expert tends to describe what they teach
  * LEARN terms: how a beginner tends to describe what they want
Only a small share of words is shared, which is exactly the "two people describe the
same skill in different words" problem from the paper's abstract. Keyword search (B1)
suffers on it, while semantic matching (B2+) should not.
"""

CATALOG = {
    # ---------------- Programming ----------------
    "Python Programming": ("Programming", ["python", "pandas", "decorators", "generators", "pip", "virtualenv", "scripting"], ["coding", "beginner", "automate", "boring", "tasks", "first", "language"]),
    "JavaScript": ("Programming", ["javascript", "es6", "closures", "promises", "async", "dom", "node"], ["website", "interactive", "buttons", "browser", "scripts", "frontend", "code"]),
    "Java": ("Programming", ["java", "jvm", "oop", "spring", "maven", "generics", "collections"], ["enterprise", "android", "classes", "objects", "college", "exam", "programming"]),
    "C++": ("Programming", ["cpp", "pointers", "stl", "templates", "memory", "raii", "compiler"], ["competitive", "fast", "games", "low", "level", "programming", "contests"]),
    "Data Structures & Algorithms": ("Programming", ["algorithms", "complexity", "graphs", "dynamic", "programming", "trees", "heaps"], ["interview", "leetcode", "placement", "crack", "coding", "rounds", "problems"]),
    "Git & Version Control": ("Programming", ["git", "branching", "rebase", "merge", "commits", "github", "workflow"], ["save", "versions", "code", "team", "collaborate", "undo", "changes"]),
    "SQL & Databases": ("Programming", ["sql", "joins", "indexes", "normalization", "postgres", "queries", "transactions"], ["tables", "data", "store", "records", "reports", "database", "fetch"]),
    "Mobile App Development": ("Programming", ["flutter", "kotlin", "swift", "widgets", "dart", "android", "ios"], ["phone", "app", "build", "mobile", "publish", "playstore", "own"]),
    # ---------------- Data & AI ----------------
    "Machine Learning": ("Data & AI", ["regression", "classification", "sklearn", "features", "overfitting", "models", "training"], ["predict", "ai", "computers", "learn", "data", "smart", "patterns"]),
    "Deep Learning": ("Data & AI", ["neural", "networks", "pytorch", "backpropagation", "cnn", "transformers", "gpu"], ["ai", "brain", "images", "recognize", "chatgpt", "how", "works"]),
    "Data Analysis with Excel": ("Data & AI", ["excel", "pivot", "vlookup", "formulas", "spreadsheets", "charts", "xlookup"], ["office", "sheets", "numbers", "summaries", "boss", "reports", "tables"]),
    "Data Visualization": ("Data & AI", ["tableau", "powerbi", "dashboards", "matplotlib", "storytelling", "charts", "kpi"], ["graphs", "present", "insights", "pretty", "visual", "numbers", "show"]),
    "Statistics": ("Data & AI", ["probability", "hypothesis", "testing", "regression", "distributions", "variance", "inference"], ["averages", "math", "chance", "research", "survey", "results", "understand"]),
    "Natural Language Processing": ("Data & AI", ["nlp", "tokenization", "embeddings", "bert", "sentiment", "spacy", "corpus"], ["text", "language", "chatbot", "understand", "words", "reviews", "ai"]),
    "Computer Vision": ("Data & AI", ["opencv", "detection", "segmentation", "yolo", "cnn", "images", "pixels"], ["camera", "photos", "recognize", "faces", "objects", "detect", "pictures"]),
    # ---------------- Web & Cloud ----------------
    "React": ("Web & Cloud", ["react", "hooks", "jsx", "components", "state", "redux", "vite"], ["website", "modern", "ui", "pages", "single", "page", "app"]),
    "HTML & CSS": ("Web & Cloud", ["html", "css", "flexbox", "grid", "responsive", "semantic", "tailwind"], ["webpage", "design", "layout", "look", "nice", "first", "site"]),
    "Node.js Backend": ("Web & Cloud", ["node", "express", "rest", "middleware", "apis", "jwt", "server"], ["backend", "login", "server", "connect", "app", "data", "save"]),
    "Docker & Kubernetes": ("Web & Cloud", ["docker", "kubernetes", "containers", "helm", "pods", "orchestration", "images"], ["deploy", "run", "anywhere", "servers", "ship", "apps", "cloud"]),
    "AWS Cloud": ("Web & Cloud", ["aws", "ec2", "s3", "lambda", "iam", "vpc", "cloudformation"], ["cloud", "host", "online", "servers", "amazon", "certification", "website"]),
    "Cybersecurity Basics": ("Web & Cloud", ["security", "owasp", "encryption", "phishing", "firewalls", "pentesting", "vulnerabilities"], ["hackers", "safe", "protect", "accounts", "passwords", "online", "attacks"]),
    "Linux Command Line": ("Web & Cloud", ["linux", "bash", "shell", "permissions", "grep", "processes", "ssh"], ["terminal", "commands", "ubuntu", "black", "screen", "server", "scared"]),
    # ---------------- Design ----------------
    "UI/UX Design": ("Design", ["figma", "wireframes", "prototyping", "usability", "personas", "heuristics", "ux"], ["app", "screens", "design", "user", "friendly", "look", "good"]),
    "Graphic Design": ("Design", ["photoshop", "illustrator", "typography", "composition", "branding", "vectors", "layouts"], ["posters", "logos", "instagram", "creative", "designs", "make", "graphics"]),
    "Video Editing": ("Design", ["premiere", "davinci", "timeline", "color", "grading", "cuts", "transitions"], ["youtube", "videos", "edit", "reels", "vlog", "clips", "cool"]),
    "Photography": ("Design", ["aperture", "iso", "shutter", "exposure", "composition", "lightroom", "dslr"], ["camera", "pictures", "better", "photos", "phone", "shoot", "click"]),
    "3D Modelling with Blender": ("Design", ["blender", "meshes", "sculpting", "uv", "rendering", "shaders", "rigging"], ["3d", "models", "animation", "characters", "games", "create", "objects"]),
    "Drawing & Sketching": ("Design", ["sketching", "perspective", "shading", "anatomy", "gesture", "linework", "pencil"], ["draw", "art", "beginner", "doodle", "faces", "hobby", "paper"]),
    "Animation": ("Design", ["keyframes", "easing", "rigging", "after", "effects", "motion", "timing"], ["cartoon", "moving", "animate", "short", "film", "characters", "fun"]),
    # ---------------- Languages ----------------
    "Spoken English": ("Languages", ["pronunciation", "fluency", "intonation", "conversation", "vocabulary", "accent", "phonetics"], ["speak", "confidently", "interviews", "english", "talk", "nervous", "improve"]),
    "Business English Writing": ("Languages", ["emails", "grammar", "tone", "concise", "reports", "proposals", "formal"], ["write", "professional", "office", "mails", "english", "correct", "work"]),
    "Hindi": ("Languages", ["hindi", "devanagari", "grammar", "conversational", "vocabulary", "script", "pronunciation"], ["north", "india", "speak", "talk", "friends", "movies", "language"]),
    "Tamil": ("Languages", ["tamil", "script", "grammar", "conversational", "literature", "vocabulary", "spoken"], ["chennai", "speak", "local", "language", "talk", "friends", "read"]),
    "French": ("Languages", ["french", "conjugation", "delf", "grammar", "pronunciation", "vocabulary", "subjunctive"], ["paris", "travel", "europe", "speak", "language", "study", "abroad"]),
    "German": ("Languages", ["german", "cases", "goethe", "grammar", "articles", "vocabulary", "pronunciation"], ["germany", "masters", "study", "abroad", "language", "speak", "jobs"]),
    "Japanese": ("Languages", ["japanese", "hiragana", "katakana", "kanji", "jlpt", "keigo", "grammar"], ["anime", "japan", "read", "manga", "speak", "language", "travel"]),
    "Public Speaking": ("Languages", ["rhetoric", "delivery", "storytelling", "presence", "toastmasters", "voice", "structure"], ["stage", "fear", "presentations", "speech", "audience", "confidence", "talk"]),
    # ---------------- Music & Arts ----------------
    "Guitar": ("Music & Arts", ["chords", "strumming", "fingerstyle", "scales", "fretboard", "tabs", "barre"], ["play", "songs", "acoustic", "instrument", "strings", "music", "beginner"]),
    "Piano & Keyboard": ("Music & Arts", ["piano", "scales", "sight", "reading", "arpeggios", "chords", "technique"], ["keyboard", "play", "songs", "music", "instrument", "keys", "learn"]),
    "Carnatic Vocal": ("Music & Arts", ["carnatic", "ragas", "talas", "swaras", "kritis", "gamakas", "sruti"], ["singing", "classical", "voice", "south", "indian", "music", "songs"]),
    "Music Production": ("Music & Arts", ["daw", "ableton", "mixing", "mastering", "synthesis", "midi", "eq"], ["beats", "make", "music", "songs", "producer", "laptop", "tracks"]),
    "Singing": ("Music & Arts", ["breath", "support", "pitch", "range", "vocal", "technique", "resonance"], ["sing", "better", "voice", "songs", "karaoke", "tune", "notes"]),
    "Dance": ("Music & Arts", ["choreography", "footwork", "rhythm", "freestyle", "isolations", "bharatanatyam", "hiphop"], ["dance", "moves", "wedding", "fitness", "steps", "music", "fun"]),
    "Creative Writing": ("Music & Arts", ["narrative", "characterization", "plot", "dialogue", "prose", "editing", "voice"], ["stories", "write", "novel", "poems", "imagination", "blog", "ideas"]),
    # ---------------- Business ----------------
    "Digital Marketing": ("Business", ["seo", "sem", "funnels", "analytics", "campaigns", "conversion", "ads"], ["promote", "business", "online", "customers", "grow", "sales", "instagram"]),
    "Personal Finance": ("Business", ["budgeting", "mutual", "funds", "sip", "tax", "compounding", "insurance"], ["money", "save", "invest", "salary", "manage", "future", "wealth"]),
    "Stock Market Investing": ("Business", ["equities", "valuation", "fundamentals", "technical", "analysis", "portfolio", "derivatives"], ["shares", "trading", "invest", "money", "zerodha", "profit", "market"]),
    "Entrepreneurship": ("Business", ["startup", "mvp", "validation", "fundraising", "pitch", "product", "market"], ["business", "idea", "start", "own", "company", "founder", "launch"]),
    "Project Management": ("Business", ["agile", "scrum", "kanban", "stakeholders", "risk", "pmp", "sprints"], ["team", "deadlines", "organize", "plan", "projects", "manage", "lead"]),
    "Accounting Basics": ("Business", ["ledger", "debits", "credits", "balance", "sheet", "tally", "gst"], ["accounts", "books", "business", "money", "track", "income", "expenses"]),
    "Content Writing & Copywriting": ("Business", ["copywriting", "headlines", "seo", "persuasion", "cta", "tone", "editing"], ["write", "blogs", "freelance", "articles", "earn", "content", "websites"]),
    # ---------------- Life & Wellness ----------------
    "Yoga": ("Life & Wellness", ["asanas", "pranayama", "alignment", "vinyasa", "hatha", "flexibility", "breathwork"], ["stretch", "relax", "health", "back", "pain", "calm", "morning"]),
    "Fitness Training": ("Life & Wellness", ["strength", "hypertrophy", "progressive", "overload", "mobility", "conditioning", "programming"], ["gym", "muscle", "lose", "weight", "workout", "fit", "body"]),
    "Cooking": ("Life & Wellness", ["knife", "skills", "spices", "tempering", "baking", "techniques", "recipes"], ["cook", "food", "kitchen", "meals", "tasty", "home", "dishes"]),
    "Meditation & Mindfulness": ("Life & Wellness", ["mindfulness", "awareness", "breathing", "vipassana", "focus", "attention", "practice"], ["stress", "anxiety", "calm", "sleep", "peace", "mind", "relax"]),
    "Chess": ("Life & Wellness", ["openings", "tactics", "endgames", "strategy", "calculation", "elo", "positional"], ["chess", "win", "games", "play", "better", "friends", "online"]),
    "Nutrition": ("Life & Wellness", ["macros", "protein", "micronutrients", "diet", "planning", "metabolism", "calories"], ["eat", "healthy", "food", "weight", "diet", "energy", "meals"]),
    "Gardening": ("Life & Wellness", ["soil", "composting", "propagation", "pruning", "hydroponics", "seeds", "pests"], ["plants", "grow", "balcony", "garden", "vegetables", "home", "green"]),
    "Car Driving": ("Life & Wellness", ["clutch", "control", "parking", "manoeuvres", "traffic", "rules", "defensive"], ["drive", "car", "license", "road", "scared", "learn", "test"]),
    "Sign Language": ("Life & Wellness", ["isl", "fingerspelling", "signs", "grammar", "deaf", "culture", "expressions"], ["communicate", "deaf", "friends", "hands", "language", "signs", "learn"]),
}

assert len(CATALOG) == 60, len(CATALOG)
CATEGORIES = sorted({c for c, _, _ in CATALOG.values()})
assert len(CATEGORIES) == 8, CATEGORIES

TEACH_TEMPLATES = [
    "I teach {a} and {b}, with hands-on practice in {c}.",
    "Structured sessions on {a}, {b} and {c} for motivated peers.",
    "{A} from fundamentals to {b}; we will also cover {c} and {d}.",
    "Experienced with {a}. Happy to walk you through {b}, {c} and real examples.",
    "Practical {a} mentoring: {b}, {c}, {d}.",
]

LEARN_TEMPLATES = [
    "I want to {verb} {x} {y}, I am a {lvl}.",
    "Looking for help with {x} and {y}. {lvl_cap} here.",
    "Can someone teach me {x}? I need it for {y}.",
    "Need a patient mentor, want to {verb} {x}, {y} and {z}.",
    "{lvl_cap}: hoping to {verb} {x} {y} soon.",
]
