-- 诊所管理系统 SQLite 数据库 schema

-- 患者信息表
CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    gender TEXT CHECK(gender IN ('男', '女')),
    birth_date DATE,
    phone TEXT,
    allergy_history TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 诊断库表
CREATE TABLE IF NOT EXISTS diagnoses_catalog (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT CHECK(type IN ('中医', '西医')) NOT NULL,
    code TEXT,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 为诊断编码创建索引
CREATE INDEX IF NOT EXISTS idx_diagnoses_catalog_code ON diagnoses_catalog(code);

-- 病历记录表
CREATE TABLE IF NOT EXISTS medical_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    record_number TEXT NOT NULL UNIQUE,
    patient_id INTEGER NOT NULL,
    visit_date DATE NOT NULL,
    chief_complaint TEXT,
    present_illness TEXT,
    past_history TEXT,
    physical_exam TEXT,
    treatment_plan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id)
);

-- 病历诊断关联表
CREATE TABLE IF NOT EXISTS medical_record_diagnoses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    medical_record_id INTEGER NOT NULL,
    diagnosis_id INTEGER NOT NULL,
    diagnosis_type TEXT CHECK(diagnosis_type IN ('primary', 'secondary', 'tcm', 'western')) DEFAULT 'primary',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (medical_record_id) REFERENCES medical_records(id) ON DELETE CASCADE,
    FOREIGN KEY (diagnosis_id) REFERENCES diagnoses_catalog(id),
    UNIQUE (medical_record_id, diagnosis_id)
);

-- 为关联表创建索引
CREATE INDEX IF NOT EXISTS idx_mrd_medical_record_id ON medical_record_diagnoses(medical_record_id);
CREATE INDEX IF NOT EXISTS idx_mrd_diagnosis_id ON medical_record_diagnoses(diagnosis_id);

-- 中药资料表
CREATE TABLE IF NOT EXISTS herbs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    properties TEXT,
    meridians TEXT,
    functions TEXT,
    indications TEXT,
    usage TEXT,
    contraindications TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 药品库表
CREATE TABLE IF NOT EXISTS medicines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    generic_name TEXT NOT NULL,
    brand_name TEXT,
    specification TEXT,
    manufacturer TEXT,
    stock INTEGER DEFAULT 0,
    purchase_price REAL,
    retail_price REAL,
    type TEXT CHECK(type IN ('中药', '西药')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 处方主表
CREATE TABLE IF NOT EXISTS prescriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prescription_number TEXT NOT NULL UNIQUE,
    medical_record_id INTEGER NOT NULL,
    patient_id INTEGER NOT NULL,
    type TEXT CHECK(type IN ('中药', '西药')) NOT NULL,
    formula_name TEXT,
    dose_count INTEGER DEFAULT 1,
    usage_instructions TEXT,
    total_price REAL,
    status TEXT CHECK(status IN ('draft', 'issued', 'dispensed', 'completed')) DEFAULT 'draft',
    created_by INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (medical_record_id) REFERENCES medical_records(id),
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 处方-药材关联表
CREATE TABLE IF NOT EXISTS prescription_herbs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prescription_id INTEGER NOT NULL,
    herb_id INTEGER NOT NULL,
    dosage REAL NOT NULL CHECK(dosage > 0),
    unit TEXT DEFAULT 'g',
    note TEXT,
    total_dosage REAL GENERATED ALWAYS AS (dosage * (SELECT dose_count FROM prescriptions WHERE id = prescription_id)) VIRTUAL,
    FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE CASCADE,
    FOREIGN KEY (herb_id) REFERENCES herbs(id)
);

-- 处方-西药关联表
CREATE TABLE IF NOT EXISTS prescription_medicines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prescription_id INTEGER NOT NULL,
    medicine_id INTEGER NOT NULL,
    quantity REAL NOT NULL CHECK(quantity > 0),
    unit TEXT DEFAULT '片',
    usage_instruction TEXT,
    days INTEGER DEFAULT 1,
    total_quantity REAL GENERATED ALWAYS AS (quantity * days) VIRTUAL,
    FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE CASCADE,
    FOREIGN KEY (medicine_id) REFERENCES medicines(id)
);

-- 方剂表（核心表）
CREATE TABLE IF NOT EXISTS formulas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,                 -- 方剂名称（如"桂枝汤"）
    source TEXT,                        -- 出处（如"《伤寒论》"）
    analysis TEXT,                      -- 方解
    indications TEXT,                   -- 主治
    contraindications TEXT,             -- 禁忌
    is_custom BOOLEAN DEFAULT 1,        -- 标记是否为用户自定义方剂
    created_by INTEGER,                 -- 创建者ID（可用于权限管理）
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) -- 如果以后有用户表
);

-- 方剂-药材组成表（关联表）
CREATE TABLE IF NOT EXISTS formula_herbs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    formula_id INTEGER NOT NULL,        -- 关联方剂ID
    herb_id INTEGER NOT NULL,           -- 关联药材ID
    dosage REAL NOT NULL CHECK(dosage > 0), -- 剂量
    unit TEXT DEFAULT 'g',              -- 单位
    note TEXT,                          -- 特殊用法备注（如"先煎"、"后下"）
    sequence INTEGER,                   -- 药材在方中的顺序
    FOREIGN KEY (formula_id) REFERENCES formulas(id) ON DELETE CASCADE,
    FOREIGN KEY (herb_id) REFERENCES herbs(id),
    UNIQUE (formula_id, herb_id)        -- 防止重复添加同一药材
);

-- 为方剂表创建索引
CREATE INDEX IF NOT EXISTS idx_formulas_name ON formulas(name);
CREATE INDEX IF NOT EXISTS idx_formula_herbs_formula_id ON formula_herbs(formula_id);
CREATE INDEX IF NOT EXISTS idx_formula_herbs_herb_id ON formula_herbs(herb_id);

-- 索引优化
CREATE INDEX IF NOT EXISTS idx_patients_name ON patients(name);
CREATE INDEX IF NOT EXISTS idx_medical_records_patient_id ON medical_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_herbal_prescriptions_medical_record_id ON herbal_prescriptions(medical_record_id);
CREATE INDEX IF NOT EXISTS idx_western_prescriptions_medical_record_id ON western_prescriptions(medical_record_id);
CREATE INDEX IF NOT EXISTS idx_herbal_prescription_items_prescription_id ON herbal_prescription_items(prescription_id);
CREATE INDEX IF NOT EXISTS idx_western_prescription_items_prescription_id ON western_prescription_items(prescription_id);

-- 触发器: 更新updated_at字段
CREATE TRIGGER IF NOT EXISTS update_patients_updated_at
AFTER UPDATE ON patients
FOR EACH ROW
BEGIN
    UPDATE patients SET updated_at = CURRENT_TIMESTAMP WHERE id = old.id;
END;

CREATE TRIGGER IF NOT EXISTS update_medical_records_updated_at
AFTER UPDATE ON medical_records
FOR EACH ROW
BEGIN
    UPDATE medical_records SET updated_at = CURRENT_TIMESTAMP WHERE id = old.id;
END;

CREATE TRIGGER IF NOT EXISTS update_medicines_updated_at
AFTER UPDATE ON medicines
FOR EACH ROW
BEGIN
    UPDATE medicines SET updated_at = CURRENT_TIMESTAMP WHERE id = old.id;
END;

-- 初始化数据: 常见诊断类型
INSERT OR IGNORE INTO diagnoses_catalog (name, type, code, description)
VALUES
    ('急性上呼吸道感染', '西医', 'J06.9', '由病毒或细菌引起的上呼吸道感染'),
    ('风寒感冒', '中医', 'TCM-B000', '由风寒之邪外袭、肺气失宣所致'),
    ('风热感冒', '中医', 'TCM-B001', '由风热之邪犯表、肺气失和所致'),
    ('高血压', '西医', 'I10', '体循环动脉血压增高的慢性疾病'),
    ('气滞血瘀', '中医', 'TCM-R000', '气机郁滞而致血行瘀阻的病理变化');

-- 初始化数据: 常用中药
INSERT OR IGNORE INTO herbs (name, properties, meridians, functions, indications)
VALUES
    ('桂枝', '辛、甘，温', '归心、肺、膀胱经', '发汗解肌，温通经脉，助阳化气', '风寒感冒，脘腹冷痛，血寒经闭，关节痹痛，痰饮，水肿，心悸'),
    ('白芍', '苦、酸，微寒', '归肝、脾经', '养血调经，敛阴止汗，柔肝止痛，平抑肝阳', '血虚萎黄，月经不调，自汗，盗汗，胁痛，腹痛，四肢挛痛，肝阳上亢，头痛眩晕'),
    ('甘草', '甘，平', '归心、肺、脾、胃经', '补脾益气，清热解毒，祛痰止咳，缓急止痛，调和诸药', '脾胃虚弱，倦怠乏力，心悸气短，咳嗽痰多，脘腹、四肢挛急疼痛，痈肿疮毒，缓解药物毒性、烈性');

-- 初始化数据: 常用西药
INSERT OR IGNORE INTO medicines (generic_name, brand_name, specification, manufacturer, type)
VALUES
    ('阿莫西林胶囊', '阿莫仙', '0.25g*24粒', '珠海联邦制药', '西药'),
    ('布洛芬缓释胶囊', '芬必得', '0.3g*20粒', '中美天津史克制药', '西药'),
    ('维生素C片', '力度伸', '100mg*30片', '拜耳医药保健', '西药');