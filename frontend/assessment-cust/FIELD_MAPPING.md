# Field Mapping: User List vs Current Form

## Current Form Structure (4 Steps)
- **Step 1:** Identity & Profile (Personal Identification, Birth & Legal Status, Digital Footprint)
- **Step 2:** Biometrics & Passport
- **Step 3:** Family & Ties
- **Step 4:** Travel & Security

---

## Section 1: Personal, Address, and Phone Information
**Target: Step 1 — Personal Identification / new "Contact & Address" section**

| Field | Status | Current Location | Notes |
|-------|--------|------------------|-------|
| Surnames (As shown in passport) | ⚠️ Partial | Full Name | Split into Surnames + Given Names |
| Given Names (As shown in passport) | ⚠️ Partial | Full Name | Split from Full Name |
| Full Name in Native Alphabet | ✅ Exists | Full Name (Alternative) | Same purpose |
| Other Names Used | ✅ Exists | Alias / Other Names | Same |
| Telecode Name | ❌ Missing | — | **Add to Step 1, Personal Identification** |
| Sex (Male / Female) | ❌ Missing | — | **Add to Step 1, Birth & Legal Status** |
| Marital Status | ✅ Exists | Birth & Legal Status | Add "Legally Separated" option |
| Date and Place of Birth | ✅ Exists | DOB, Place of Birth, Country of Birth | Same |
| Country of Origin/Nationality | ✅ Exists | Current Nationality | Same |
| National Identification Number (e.g. NIN) | ❌ Missing | — | **Add to Step 1, Birth & Legal Status** |
| Home Address | ❌ Missing | — | **Add new section: Contact & Address** |
| Phone (Primary, Secondary, Work) | ❌ Missing | — | **Add to Contact & Address** |
| Email Address | ❌ Missing | — | **Add to Contact & Address** |
| Social Media | ✅ Exists | Digital Footprint Inventory | Same |

---

## Section 2: Passport Information
**Target: Step 2 — Passport Details**

| Field | Status | Current Location | Notes |
|-------|--------|------------------|-------|
| Passport Type | ✅ Exists | Passport Type | Add "Regular" and "Official" options (currently Ordinary, Diplomatic, Service) |
| Passport Number | ✅ Exists | Document Number | Same |
| Passport Book Number | ❌ Missing | — | **Add to Step 2, Passport Details** |
| Country/Authority that Issued Passport | ✅ Exists | Issuing Country | Same |
| City/State/Country Where Issued | ❌ Missing | — | **Add to Step 2, Passport Details** |
| Issuance Date & Expiration Date | ✅ Exists | Date of Issue, Expiry Date | Same |

---

## Section 3: Travel Information
**Target: Step 4 — new "Trip Details" section**

| Field | Status | Current Location | Notes |
|-------|--------|------------------|-------|
| Purpose of Trip | ⚠️ Partial | Travel table has "Purpose" per entry | Need top-level Purpose of Trip |
| Specific Travel Plans (Yes/No) | ❌ Missing | — | **Add to Step 4, new Trip Details section** |
| If No: Intended Date of Arrival and Length of Stay | ❌ Missing | — | **Add to Step 4, Trip Details** |
| Address Where You Will Stay | ❌ Missing | — | **Add to Step 4, Trip Details** |
| Person/Entity Paying for Your Trip | ❌ Missing | — | **Add to Step 4, Trip Details** |

---

## Section 4: Travel Companions & Previous Travel History
**Target: Step 4 — Travel section**

| Field | Status | Current Location | Notes |
|-------|--------|------------------|-------|
| Persons Traveling with You | ❌ Missing | — | **Add to Step 4, Travel section** |
| Have you ever been in U.S./UK/CANADA/EU? | ⚠️ Partial | Travel table | Table exists but no specific Yes/No + dates |
| Have you ever been issued a visa? | ❌ Missing | — | **Add to Step 4, Travel section** |
| Have you ever been refused a visa? | ✅ Exists | Visa Refusal History | Same |

---

## Section 5: Point of Contact (U.S./UK/CANADA/EU)
**Target: Step 4 — new "Point of Contact" section**

| Field | Status | Current Location | Notes |
|-------|--------|------------------|-------|
| Contact Person Name | ❌ Missing | — | **Add to Step 4, Point of Contact** |
| Organization Name | ❌ Missing | — | **Add to Step 4, Point of Contact** |
| Relationship to You | ❌ Missing | — | **Add to Step 4, Point of Contact** |
| Address and Phone of Contact | ❌ Missing | — | **Add to Step 4, Point of Contact** |

---

## Section 6: Family Information
**Target: Step 3 — Family & Ties**

| Field | Status | Current Location | Notes |
|-------|--------|------------------|-------|
| Father's Full Name and DOB | ✅ Exists | Parent 1 (Father) | Same |
| Mother's Full Name and DOB | ✅ Exists | Parent 2 (Mother) | Same |
| Is Father/Mother in U.S./UK/CANADA/EU? | ❌ Missing | — | **Add to Step 3, Parents' Information** |
| Immediate Relatives in U.S.? (Fiancé, Spouse, Child, Sibling) | ⚠️ Partial | Spouse, Children | Need explicit Yes/No + relationship type |

---

## Section 7: Work, Education, and Training
**Target: NEW Step or add to Step 1/3**

| Field | Status | Current Location | Notes |
|-------|--------|------------------|-------|
| Primary Occupation | ❌ Missing | — | **Add new section — consider Step 1 or new Step** |
| Present Employer/School Name | ❌ Missing | — | **Add** |
| Work/School Address & Phone | ❌ Missing | — | **Add** |
| Start Date & Monthly Salary | ❌ Missing | — | **Add** |
| Briefly Describe your Duties | ❌ Missing | — | **Add** |
| Previous Employment (Past 5 Years) | ❌ Missing | — | **Add** |
| Education History | ❌ Missing | — | **Add** |

**→ Entire Section 7 is missing. Place in new "Employment & Education" section (could be Step 2.5 or merge into Step 1).**

---

## Section 8: Security and Background
**Target: Step 4 — Security & Background Assessment**

| Field | Status | Current Location | Notes |
|-------|--------|------------------|-------|
| Part 1: Communicable diseases or mental disorders | ❌ Missing | — | **Add to Step 4, Security section** |
| Part 2: Criminal record, drug trafficking, money laundering | ⚠️ Partial | Q1 (Criminal) exists | Expand or add drug/money laundering |
| Part 3: Terrorism, genocide, torture | ⚠️ Partial | Q2 (Terrorism) exists | Same |
| Part 4: Immigration law violations | ⚠️ Partial | Q3 (Deportation) exists | Same |

**→ Add Part 1 (health). Parts 2–4 partially covered by existing 3 security questions.**

---

## Summary: Missing Fields by Step

### Step 1 (Identity) — Add:
- Surnames (split from Full Name)
- Given Names (split from Full Name)
- Telecode Name
- Sex (Male / Female)
- National Identification Number (NIN)
- Marital Status: add "Legally Separated"
- **New section: Contact & Address**
  - Home Address (Street, City, State, Postal Code, Country)
  - Phone (Primary, Secondary, Work)
  - Email Address

### Step 2 (Passport) — Add:
- Passport Book Number
- City/State/Country Where Issued
- Passport Type: align options (Regular, Official, Diplomatic)

### Step 3 (Family) — Add:
- Is Father/Mother in U.S./UK/CANADA/EU? (Yes/No)
- Do you have Immediate Relatives in U.S.? (Fiancé, Spouse, Child, Sibling) — explicit Yes/No

### Step 4 (Travel) — Add:
- **New section: Trip Details**
  - Purpose of Trip
  - Specific Travel Plans (Yes/No)
  - If No: Intended Date of Arrival, Length of Stay
  - Address Where You Will Stay
  - Person/Entity Paying for Trip
- **New section: Travel Companions**
  - Persons Traveling with You (Names, relationship)
- Have you ever been issued a U.S./UK/CANADA/EU visa? (visa number, date)
- **New section: Point of Contact**
  - Contact Person Name
  - Organization Name
  - Relationship to You
  - Address and Phone of Contact
- **Security: Add Part 1** — Communicable diseases or mental disorders (Yes/No)

### New Step or Section — Employment & Education:
- Primary Occupation
- Present Employer/School Name
- Work/School Address & Phone
- Start Date & Monthly Salary
- Briefly Describe your Duties
- Previous Employment (Past 5 Years)
- Education History

---

## Recommended Step Layout (After Changes)

| Step | Title | Sections |
|------|-------|----------|
| 1 | Identity & Profile | Personal Identification, Birth & Legal Status, Contact & Address, Digital Footprint |
| 2 | Passport & Biometrics | Passport Photo, Passport Details |
| 3 | Family & Ties | Spouse, Children, Parents, Proof of Ties |
| 4 | Employment & Education | Work, Education (NEW) |
| 5 | Travel & Security | Trip Details, Travel History, Companions, Point of Contact, Visa History, Security |

*Or keep 4 steps and merge Employment into Step 1 or 3.*
