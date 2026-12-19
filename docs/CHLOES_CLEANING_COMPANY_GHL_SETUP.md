# Chloe's Cleaning Company - GoHighLevel & Yelp Connection Blueprint

**Location Name:** Chloe's Cleaning Company  
**Location ID:** `sqIAajcvKU6qXyi7CQKO`  
**Business Contact:** Claire Lancaster (`info@chloescleaningcompany.com` | `+13039050051`), Gordon Lancaster (`gordon@chloescleaningcompany.com` | `+17207384618`), Harah McGee (`support@chloescleaningcompany.com` | `+17207384618`)  
**Business Phone:** `(720) 738-4618` (`+17207384618`)  
**City / State:** Commerce City, CO  
**Timezone:** `America/Denver`  
**Website:** https://chloescleaningcompany.com/  

---

## 1. Custom Fields (Created & Live via API)

All dedicated Yelp custom fields have been provisioned in GoHighLevel inside folder **`Yelp Lead Details`** (Folder ID: `CQHEi71KdAZ4XH4IgZ7e`):

| Field Name | Field Key | ID | Data Type | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Yelp Service Type** | `contact.yelp_service_type` | `11ET7YjEoZKwa37txi1n` | TEXT | Deep Clean, Standard Clean, Move-Out, etc. |
| **Yelp Bedrooms** | `contact.yelp_bedrooms` | `D2Uk5I45BPdyyObS0DIg` | TEXT | Number of bedrooms specified in survey |
| **Yelp Bathrooms** | `contact.yelp_bathrooms` | `coXYZPyKXUbqK6Xy2psG` | TEXT | Number of bathrooms specified in survey |
| **Yelp Cleaning Frequency** | `contact.yelp_cleaning_frequency` | `SRGKW1hqgzXLsuDRZcPP` | TEXT | Cleaning frequency (one-time, weekly, bi-weekly) |
| **Yelp Notes / Customer Request** | `contact.yelp_notes__customer_request` | `jX2CGC6rCEe7ciJ43zvi` | LARGE_TEXT | Full questionnaire summary and customer notes |
| **Yelp Lead ID** | `contact.yelp_lead_id` | `FBrvGuNX1tKgCslaBqo4` | TEXT | Yelp's unique lead/conversation identifier *(existing field moved into folder)* |
| **Yelp Phone Captured** | `contact.yelp_phone_captured` | `nSu52dRLmxSpS8CsNu38` | TEXT | Customer direct phone captured from Yelp |

> **Folder Organization in GHL UI:**  
> All 7 custom fields are nested inside the folder **`Yelp Lead Details`** (`CQHEi71KdAZ4XH4IgZ7e`) under **Settings ➔ Custom Fields**.

---

## 2. Tags (Created & Live via API)

Standardized lifecycle tags have been provisioned:

| Tag Name | Tag ID | Application Trigger |
| :--- | :--- | :--- |
| **`source: yelp`** | `ZFrKCXpKxLq5yiKgJpEq` | Applied upon lead creation |
| **`yelp-lead`** | `JoUKFzEFaT71yHrNwhNj` | Identifies active Yelp leads |
| **`yelp-phone-captured`** | `uB4ASwWX2e1NYOIh2rgW` | Applied when direct customer phone is provided |
| **`yelp-no-phone`** | `vShNwTieEQHwRhLAswzk` | Applied when customer only uses masked Yelp relay |
| **`yelp-quote-sent`** | `GiIln1wPrQ5XsXTw042W` | Applied when quote message is dispatched |
| **`yelp-booked`** | `gDjqPDn95u9cMQu317zJ` | Applied when booking is confirmed |

---

## 3. Pipelines & Opportunity Routing

Target Pipeline: **`Pipeline 7 - Yelp Leads Pipeline`** (`Z7jIHKuwujMQxNHcNR1K`)

| Stage | Stage ID | Yelp Ingestion Role |
| :--- | :--- | :--- |
| **New Leads** | `11b9ff17-b8b5-402c-b031-14abd5659d13` | **Initial landing stage for every new Yelp lead** |
| **No Answer** | `6d190ef1-22e7-40e8-b031-dd84628e2bdd` | When customer doesn't respond to greeting |
| **Quoted** | `c2c75e2e-1ce1-45e9-a0ff-1a9e6052c331` | Moved when quote is delivered |
| **Follow Up (Manual)** | `715db8ef-7991-43f4-a509-ef39f6fe2849` | Rep manual follow up |
| **Follow Up (Automated)** | `3bd12d9e-e7af-4439-a4d8-4d6c7b4ecda9` | Drip sequence |
| **Interested but not booked** | `88483a8b-abec-48cb-853f-4b0d64724a9d` | Active interest |
| **Not Qualified** | `6567c1fe-19bc-46d1-955a-6d20f186ec3d` | Outside service area / declined |
| **Closed Won** | `3ac14ef3-92d9-4268-a71a-03c761d600bc` | Booking confirmed |

---

## 4. Workflow Blueprint (Folder: `(Yelp Leads)`) — Jacksonville Standard

Under **Automation ➔ Workflows ➔ Folder: `(Yelp Leads)`**:

> **Production Standard (Pure Email Relay — Zero Outbound Customer SMS):**  
> All customer-facing messages route **100% via Email (`leadsapi+...`)**. When sent via the Yelp email relay, Yelp converts it directly into a native in-app chat bubble inside the customer's Yelp app with 100% delivery.  
> Direct customer SMS from GHL is strictly avoided to eliminate A2P 10DLC compliance/carrier filtering risks and unsolicited text complaints. The phone number is preserved on the contact record for sales reps to call/text manually.

### Legacy Workflow Audit
- Existing workflow: `1. Lead Management // (1) Lead in - YELP Phone Lead` (`4dbcd1f3-d6e6-4a80-b836-46de32278858`, status: `published`). Inspect trigger in GHL UI to verify whether it conflicts with `source: yelp`.

### Workflow 1: `(Yelp Leads) Master Inbound Intake & Auto-Followup`
> **Workflow ID:** `47fc4362-655d-4b7d-bbdf-8a73b26edea1` *(created in GHL UI, status: `draft` — finalize steps & Publish; registered in `KNOWN_INTAKE_WORKFLOWS` in `src/services/ghl.ts`)*

- **Workflow Settings:** Turn **Stop on Response = ON**
- **Trigger:** Contact Tag Added ➔ `source: yelp`
- **Step 1: Create/Update Opportunity:**
  - Pipeline: `Pipeline 7 - Yelp Leads Pipeline` (`Z7jIHKuwujMQxNHcNR1K`)
  - Stage: `New Leads` (`11b9ff17-b8b5-402c-b031-14abd5659d13`)
  - Opportunity Name: `Yelp - {{contact.name}}`
- **Step 2 (Bed & Bath Guardrail If/Else Condition):**
  - **Branch 1: Both Bed & Bath Available** (`contact.yelp_bedrooms is not empty` AND `contact.yelp_bathrooms is not empty`)
    - **Action:** Send Email to `{{contact.email}}` (`leadsapi+...` relay):
      - **Subject:** `Your Cleaning Request - Chloe's Cleaning Company`
      - **Body (Plain Text):**
        > *"Hi {{contact.first_name}},\n\nThank you for reaching out to Chloe's Cleaning Company on Yelp! We received your request for a {{contact.yelp_service_type}} ({{contact.yelp_bedrooms}} bed / {{contact.yelp_bathrooms}} bath).\n\nTo give you an accurate quote, what is your approximate square footage and ideal time frame? You can also reply directly here or call/text us directly at (720) 738-4618."*
  - **Branch 2: Fallback (Either or Both Missing - Default Else):**
    - **Action:** Send Email to `{{contact.email}}` (`leadsapi+...` relay):
      - **Subject:** `Your Cleaning Request - Chloe's Cleaning Company`
      - **Body (Plain Text):**
        > *"Hi {{contact.first_name}},\n\nThank you for reaching out to Chloe's Cleaning Company on Yelp! We received your cleaning inquiry.\n\nCould you let us know your approximate square footage, number of bedrooms/bathrooms, and preferred days for your cleaning? You can reply directly here or call/text us directly at (720) 738-4618."*
- **Step 3: Wait (90 Seconds):**
  - Essential buffer: allows Yelp's companion Zap 2 (`Phone Availability`) to match and enrich the contact card with their phone number before alerting the team.
- **Step 4: Internal Notification to Owner / Sales Team:**
  - Notify Claire Lancaster (`+13039050051`) & Gordon Lancaster (`+17207384618`) via SMS or GHL In-App Notification:
    > *"New Yelp Lead: {{contact.name}} - {{contact.yelp_service_type}} | Phone: {{contact.phone}} | Bed/Bath: {{contact.yelp_bedrooms}}/{{contact.yelp_bathrooms}}"*
- **Step 5: Wait (24 Hours):**
  - *(Stop on Response = ON ensures this halts immediately if lead responds)*
- **Step 6: Update Opportunity:**
  - Move Stage to `No Answer` (`6d190ef1-22e7-40e8-b031-dd84628e2bdd`)
- **Step 7: Send 24h Follow-up Email #1 via Yelp Relay:**
  - **Subject:** `Re: Your Cleaning Request - Chloe's Cleaning Company`
  - **Body (Plain Text):**
    > *"Hi {{contact.first_name}}, just wanted to follow up on your Yelp inquiry from yesterday! Did you still need help with your cleaning? Let us know your preferred timing and we'll get your quote ready."*
- **Step 8: Wait (48 Hours):**
- **Step 9: Update Opportunity:**
  - Move Stage to `Follow Up (Automated)` (`3bd12d9e-e7af-4439-a4d8-4d6c7b4ecda9`)
- **Step 10: Send Final 72h Check-in Email #2 via Yelp Relay:**
  - **Subject:** `Checking in from Chloe's Cleaning Company`
  - **Body (Plain Text):**
    > *"Hi {{contact.first_name}}, checking in one last time regarding your cleaning request. If you still need service this week or would like to schedule for later, feel free to reply here or call/text us at (720) 738-4618. We're happy to assist!"*

---

## 5. Zapier Mapping Guide (The Defensive Guardrail Standard)

### Zap 1: Yelp Leads ➔ GoHighLevel (New Intake)
- **Trigger:** Yelp Leads ➔ `New Lead`
- **Action:** LeadConnector ➔ `Create/Update Contact`
  - **Location:** `sqIAajcvKU6qXyi7CQKO` (Chloe's Cleaning Company)
  - **First Name / Last Name:** Lead Name
  - **Email:** `Temporary Email Address` (`leadsapi+...`)
  - **Tags:** `source: yelp, yelp-lead`
  - **Yelp Service Type:** `Project Job Names`
  - **Yelp Bedrooms:** Survey Answer [Bedrooms]
  - **Yelp Bathrooms:** Survey Answer [Bathrooms]
  - **Yelp Cleaning Frequency:** Survey Answer [Frequency]
  - **Yelp Notes / Customer Request:** `Project Summary` / Survey text
  - **Yelp Lead ID:** `Lead ID`

### Zap 2: Phone Availability (Golden Master: Find ➔ Filter ➔ Update Pattern)
- **Step 1 (Trigger):** Yelp Leads ➔ `Phone Availability`
- **Step 2 (Action):** LeadConnector ➔ `Find Contact`
  - Search Field: `Email` = `Temporary Email Address` (`leadsapi+...`)
  - Consider success if nothing found = `Yes`
- **Step 3 (Filter):** Filter by Zapier ➔ Only continue if `2. ID` (Contact ID) **Exists**
- **Step 4 (Action):** LeadConnector ➔ `Update Contact`
  - Contact: `Custom` ➔ `2. ID`
  - Phone: `Phone Number`
  - Tags: `yelp-phone-captured`
  - Custom Field: `Yelp Phone Captured` = `Yes`

### Zap 3: Inbound Chat Webhook (Render Server Bridge)
- **Trigger:** `Email by Zapier` ➔ `New Inbound Email`
- **Action:** `Webhooks by Zapier` ➔ `POST`:
  - **URL:** `https://cg-lead-bridge.onrender.com/webhook/yelp/chloes-cleaning`
  - **Payload Type:** `json`
  - **Data:**
    - `name`: `1. From Name`
    - `subject`: `1. Subject`
    - `message`: `1. Body Plain`
    - `email`: *(Leave empty)*
    - `locationId`: `sqIAajcvKU6qXyi7CQKO` *(or auto-detected via brand pattern)*

---

## 6. Gmail Forwarding Standard
In the client's business Gmail receiving Yelp alerts (`info@chloescleaningcompany.com`):
- **Settings ➔ Forwarding:** Add the Zapier inbound email address and verify with the 9-digit confirmation code.
- **Settings ➔ Filters:**
  - `from: yelp.com`
  - `has the words: Chloe's Cleaning`
  - Action: Forward to Zapier inbound address.
