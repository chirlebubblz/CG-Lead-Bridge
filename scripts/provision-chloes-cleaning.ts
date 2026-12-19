import axios from 'axios';

// Chloe's Cleaning Company — GHL Sub-Account
const locationId = 'sqIAajcvKU6qXyi7CQKO';
const token = 'pit-us-91b501a6-8e9c-4538-847f-5269ac10bf21';
const API_BASE = 'https://services.leadconnectorhq.com';

const FOLDER_NAME = 'Yelp Lead Details';
const PIPELINE_NAME = 'Pipeline 7 - Yelp Leads Pipeline';

const REQUIRED_CUSTOM_FIELDS = [
  { name: 'Yelp Service Type', dataType: 'TEXT', model: 'contact', description: 'Deep Clean, Standard Clean, Move-Out, etc.' },
  { name: 'Yelp Bedrooms', dataType: 'TEXT', model: 'contact', description: 'Number of bedrooms specified in survey' },
  { name: 'Yelp Bathrooms', dataType: 'TEXT', model: 'contact', description: 'Number of bathrooms specified in survey' },
  { name: 'Yelp Cleaning Frequency', dataType: 'TEXT', model: 'contact', description: 'Cleaning frequency requested (one-time, weekly, bi-weekly)' },
  { name: 'Yelp Notes / Customer Request', dataType: 'LARGE_TEXT', model: 'contact', description: 'Full questionnaire summary and customer notes' },
  { name: 'Yelp Lead ID', dataType: 'TEXT', model: 'contact', description: "Yelp's unique lead/conversation identifier" },
  { name: 'Yelp Phone Captured', dataType: 'TEXT', model: 'contact', description: 'Direct customer phone if provided' },
];

const REQUIRED_TAGS = [
  'source: yelp',
  'yelp-lead',
  'yelp-phone-captured',
  'yelp-no-phone',
  'yelp-quote-sent',
  'yelp-booked',
];

const PIPELINE_STAGES = [
  { name: 'New Leads', position: 0 },
  { name: 'No Answer', position: 1 },
  { name: 'Quoted', position: 2 },
  { name: 'Follow Up (Manual)', position: 3 },
  { name: 'Follow Up (Automated)', position: 4 },
  { name: 'Interested but not booked', position: 5 },
  { name: 'Not Qualified', position: 6 },
  { name: 'Closed Won', position: 7 },
];

const headers = {
  Authorization: `Bearer ${token}`,
  Version: '2021-07-28',
  'Content-Type': 'application/json',
};

async function provision() {
  console.log(`\n🚀 Provisioning Chloe's Cleaning Company (${locationId})...\n`);

  // 1. Folder & Custom Fields
  console.log('--- 1. CUSTOM FIELDS & FOLDER ---');
  let folderId = '';
  try {
    const cfRes = await axios.get(`${API_BASE}/locations/${locationId}/customFields?model=contact`, { headers });
    const existing = cfRes.data?.customFields || [];

    const existingFolder = existing.find(
      (f: any) => f.documentType === 'folder' && f.name.toLowerCase() === FOLDER_NAME.toLowerCase()
    );
    if (existingFolder) {
      folderId = existingFolder.id;
      console.log(`✔️ Folder already exists: "${FOLDER_NAME}" (ID: ${folderId})`);
    } else {
      try {
        const folderCreate = await axios.post(
          `${API_BASE}/locations/${locationId}/customFields`,
          { name: FOLDER_NAME, model: 'contact', documentType: 'folder' },
          { headers }
        );
        folderId = folderCreate.data?.customFieldFolder?.id || folderCreate.data?.customField?.id || '';
        console.log(`✨ Created Folder: "${FOLDER_NAME}" (ID: ${folderId})`);
      } catch (err: any) {
        if (err.response?.data?.meta?.existingId) {
          folderId = err.response.data.meta.existingId;
          console.log(`✔️ Folder already exists (meta): "${FOLDER_NAME}" (ID: ${folderId})`);
        } else {
          console.error('⚠️ Could not create folder:', JSON.stringify(err.response?.data || err.message));
        }
      }
    }

    for (const field of REQUIRED_CUSTOM_FIELDS) {
      const match = existing.find(
        (f: any) => f.name.toLowerCase() === field.name.toLowerCase() && f.documentType !== 'folder'
      );
      if (match) {
        console.log(`✔️ Field already exists: "${field.name}" (ID: ${match.id}, Key: ${match.fieldKey})`);
        if (folderId && match.parentId !== folderId) {
          try {
            await axios.put(
              `${API_BASE}/locations/${locationId}/customFields/${match.id}`,
              { parentId: folderId },
              { headers }
            );
            console.log(`  📂 Moved into folder "${FOLDER_NAME}"`);
          } catch (e: any) {
            console.log(`  ⚠️ Could not move into folder:`, JSON.stringify(e.response?.data || e.message));
          }
        }
      } else {
        try {
          const payload = folderId ? { ...field, parentId: folderId } : field;
          const createRes = await axios.post(`${API_BASE}/locations/${locationId}/customFields`, payload, { headers });
          const newField = createRes.data?.customField;
          console.log(`✨ Created Field: "${field.name}" (ID: ${newField?.id}, Key: ${newField?.fieldKey})`);
          if (folderId && newField?.id && !newField?.parentId) {
            try {
              await axios.put(
                `${API_BASE}/locations/${locationId}/customFields/${newField.id}`,
                { parentId: folderId },
                { headers }
              );
              console.log(`  📂 Moved into folder "${FOLDER_NAME}"`);
            } catch (e: any) {
              console.log(`  ⚠️ Could not move new field into folder:`, JSON.stringify(e.response?.data || e.message));
            }
          }
        } catch (err: any) {
          console.error(`❌ Failed to create field "${field.name}":`, JSON.stringify(err.response?.data || err.message));
        }
      }
    }
  } catch (err: any) {
    console.error('Custom fields error:', JSON.stringify(err.response?.data || err.message));
  }

  // 2. Tags
  console.log('\n--- 2. TAGS ---');
  try {
    const existingTagsRes = await axios.get(`${API_BASE}/locations/${locationId}/tags`, { headers });
    const existingTags = existingTagsRes.data?.tags || [];
    const tagMap = new Map<string, any>(existingTags.map((t: any) => [t.name.toLowerCase(), t]));

    for (const tag of REQUIRED_TAGS) {
      if (tagMap.has(tag.toLowerCase())) {
        const t: any = tagMap.get(tag.toLowerCase());
        console.log(`✔️ Tag already exists: "${tag}" (ID: ${t.id})`);
      } else {
        try {
          const createRes = await axios.post(`${API_BASE}/locations/${locationId}/tags`, { name: tag }, { headers });
          const t = createRes.data?.tag;
          console.log(`✨ Created Tag: "${tag}" (ID: ${t?.id})`);
        } catch (err: any) {
          console.error(`❌ Failed to create tag "${tag}":`, JSON.stringify(err.response?.data || err.message));
        }
      }
    }
  } catch (err: any) {
    console.error('Tags error:', JSON.stringify(err.response?.data || err.message));
  }

  // 3. Pipeline
  console.log('\n--- 3. PIPELINE ---');
  let yelpPipeline: any = null;
  try {
    const pipesRes = await axios.get(`${API_BASE}/opportunities/pipelines?locationId=${locationId}`, { headers });
    const pipelines = pipesRes.data?.pipelines || [];
    yelpPipeline = pipelines.find((p: any) => /yelp/i.test(p.name));

    if (yelpPipeline) {
      console.log(`✔️ Yelp pipeline already exists: "${yelpPipeline.name}" (ID: ${yelpPipeline.id})`);
    } else {
      console.log(`Attempting to create "${PIPELINE_NAME}"...`);
      try {
        const createPipeRes = await axios.post(
          `${API_BASE}/opportunities/pipelines`,
          {
            locationId,
            name: PIPELINE_NAME,
            stages: PIPELINE_STAGES,
          },
          { headers }
        );
        yelpPipeline = createPipeRes.data?.pipeline || createPipeRes.data;
        console.log(`✨ Created Pipeline: "${yelpPipeline?.name}" (ID: ${yelpPipeline?.id})`);
      } catch (err: any) {
        console.error(
          `⚠️ Pipeline API creation failed (${err.response?.status || 'ERR'}):`,
          JSON.stringify(err.response?.data || err.message)
        );
      }
    }
  } catch (err: any) {
    console.error('Pipelines fetch error:', JSON.stringify(err.response?.data || err.message));
  }

  // 4. Final Verification
  console.log('\n--- 4. FINAL VERIFICATION ---');
  const finalCfs = await axios.get(`${API_BASE}/locations/${locationId}/customFields?model=contact`, { headers });
  const finalFields = (finalCfs.data?.customFields || []).filter(
    (f: any) => f.name.toLowerCase().includes('yelp') && f.documentType !== 'folder'
  );
  const finalTagsRes = await axios.get(`${API_BASE}/locations/${locationId}/tags`, { headers });
  const finalTags = (finalTagsRes.data?.tags || []).filter((t: any) =>
    REQUIRED_TAGS.map((r) => r.toLowerCase()).includes(t.name.toLowerCase())
  );
  const finalPipesRes = await axios.get(`${API_BASE}/opportunities/pipelines?locationId=${locationId}`, { headers });
  const finalYelpPipe = (finalPipesRes.data?.pipelines || []).find((p: any) => /yelp/i.test(p.name)) || null;

  console.log(
    JSON.stringify(
      {
        folderId: folderId || null,
        customFields: finalFields.map((f: any) => ({
          name: f.name,
          fieldKey: f.fieldKey,
          id: f.id,
          dataType: f.dataType,
          parentId: f.parentId,
        })),
        tags: finalTags.map((t: any) => ({ name: t.name, id: t.id })),
        yelpPipeline: finalYelpPipe
          ? {
              id: finalYelpPipe.id,
              name: finalYelpPipe.name,
              stages: (finalYelpPipe.stages || []).map((s: any) => ({
                name: s.name,
                id: s.id,
                position: s.position,
              })),
            }
          : null,
      },
      null,
      2
    )
  );
}

provision();
