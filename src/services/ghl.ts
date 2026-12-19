import axios from 'axios';
import { config } from '../config';
import { TokenStore } from './token-store';

export interface GHLInboundPayload {
  type: 'Custom' | 'SMS' | 'Email';
  conversationProviderId: string;
  contactId: string;
  message: string;
  attachments?: string[];
  altId?: string; // e.g. Yelp event_id or lead_id
}

const KNOWN_TOKENS: Record<string, string> = {
  // Jacksonville Cleaning Co
  'EKXbBmGEV6hnLQFQRPc7': 'pit-b26f30e8-7d61-4c6f-b925-2ed84ececcc0',
  'EKXbBmGEV6hnLQFQRPc': 'pit-b26f30e8-7d61-4c6f-b925-2ed84ececcc0',
  // Capable Clean
  's94e80clit6bCL9VBWgl': 'pit-5cd3741b-9fde-4039-91da-c869573e74ce',
  // Ascend Cleaning
  'IdJoWa68hD3nVj45Fv7f': 'pit-96e543f6-09a3-4d38-8169-62a04c8e8382',
  // The Sparkle Squad Co (Miami)
  'ThUMNqsKmDfYKMF0jsBb': 'pit-e378012e-1c77-4b34-acb0-ddd61e22880e',
  // Sunny Side Clean Team
  'WOwi6fpdaZavuqHU8Rux': 'pit-87f6619e-b38c-47e8-b3e4-bec4e87ac9cb',
  // Puget Sound Cleaners
  'MucxtGIfmvLViGQWD0CG': 'pit-3e2b6d46-5ff3-472c-bd48-16ee70d76fbc',
  // Mum's Cleaning Services Chicago
  'YVtPYdLotWLwuy5AA8Vv': 'pit-f62d319a-797d-437d-bc0c-90a55d4a3dcf',
  // Ya'll Maid Austin
  '19jBWYeRsrzDq6Oe1nth': 'pit-57efb428-1952-48f1-b70b-47f681941579',
  // Rapids Cleaning Services
  '8duUHE4ENvhQTCtg3z6o': 'pit-us-19731ed6-4097-48e4-89aa-934c295b91d0',
  // Maid Co Cleaning
  'IoU6ToP3okYmCe2CKNly': 'pit-93ff841b-eab3-4bb0-9df0-0566d13ee729',
  // Poppy Pro Cleaning
  'n1jnBtlfzNKJC4BdrN2y': 'pit-us-aa5b40ae-0b19-403c-b694-c5a695e0f1f7',
  // Chloe's Cleaning Company
  'sqIAajcvKU6qXyi7CQKO': 'pit-us-91b501a6-8e9c-4538-847f-5269ac10bf21',
};

const KNOWN_PIPELINES: Record<string, { pipelineId: string; stageId: string }> = {
  // Capable Clean
  's94e80clit6bCL9VBWgl': {
    pipelineId: 'GM4XXE47iTC20dCxblHp',
    stageId: 'e24f6709-f5ad-4952-9ce0-d1f68ffa10f3',
  },
  // Jacksonville Cleaning Co
  'EKXbBmGEV6hnLQFQRPc7': {
    pipelineId: '7ft69hadg5z9b7YrVGpJ',
    stageId: '631f6e4a-3f34-433e-8b61-11f9c7f862d0',
  },
  // Ascend Cleaning
  'IdJoWa68hD3nVj45Fv7f': {
    pipelineId: 'byoJzgmZmdowBaThHgFO',
    stageId: '531d0cb4-0f56-41c0-87ff-8e5b17574d43', // New Leads
  },
  // The Sparkle Squad Co (Miami)
  'ThUMNqsKmDfYKMF0jsBb': {
    pipelineId: 'RhbEvMN7bsMd2bekssNc',
    stageId: '1dac1178-efc1-4f67-b508-b7fe4b0cc14b', // New Leads
  },
  // Sunny Side Clean Team
  'WOwi6fpdaZavuqHU8Rux': {
    pipelineId: 'vW4C7CoS4dMyY2tN7d5F',
    stageId: '21a4a59d-4ab7-417d-9c5f-c413a013d3df', // New Leads
  },
  // Puget Sound Cleaners
  'MucxtGIfmvLViGQWD0CG': {
    pipelineId: '86PQ8Pz1Fo7R8oo2MTQQ',
    stageId: '8d0c1f69-1903-40db-8e92-d337792ef202', // New Leads
  },
  // Mum's Cleaning Services Chicago
  'YVtPYdLotWLwuy5AA8Vv': {
    pipelineId: 'dPOqOjXHi51iQpKKbsJP',
    stageId: '3a8a1718-05bc-40e2-8c0d-e03a7c645ad7', // New Leads
  },
  // Ya'll Maid Austin
  '19jBWYeRsrzDq6Oe1nth': {
    pipelineId: 'xxJiHoWuxh6cQUEh2aSW',
    stageId: '39091e9f-d5a9-4d11-9929-b9ef12138c1a', // New Lead
  },
  // Rapids Cleaning Services
  '8duUHE4ENvhQTCtg3z6o': {
    pipelineId: 'bHG1epKxLmE812KHzc78',
    stageId: 'b7c17a87-4ba9-4fb2-b73e-a4b63e308d42', // New Leads
  },
  // Maid Co Cleaning
  'IoU6ToP3okYmCe2CKNly': {
    pipelineId: 'q2zWSOq62ky1oZZpQMNQ',
    stageId: '4bc35075-b88c-4433-98b4-b55b5a78bbeb', // New Leads
  },
  // Poppy Pro Cleaning
  'n1jnBtlfzNKJC4BdrN2y': {
    pipelineId: 'M55FemPD2jOiXXEdXvDb',
    stageId: '264fee0e-4909-4ab3-abf0-12ce9080c986', // New Lead
  },
  // Chloe's Cleaning Company
  'sqIAajcvKU6qXyi7CQKO': {
    pipelineId: 'Z7jIHKuwujMQxNHcNR1K',
    stageId: '11b9ff17-b8b5-402c-b031-14abd5659d13', // New Leads
  },
};

const KNOWN_INTAKE_WORKFLOWS: Record<string, string> = {
  // Jacksonville Cleaning Co
  'EKXbBmGEV6hnLQFQRPc7': 'e8b97156-510c-4a30-bd9b-12c9dd5ccc7f',
  // Capable Clean
  's94e80clit6bCL9VBWgl': '1a15dac8-d602-48a7-948e-b25103feae23',
  // Ascend Cleaning
  'IdJoWa68hD3nVj45Fv7f': '9081ebf9-bd89-4857-9621-391c79a2db7c',
  // The Sparkle Squad Co (Miami)
  'ThUMNqsKmDfYKMF0jsBb': 'de47c01d-cab0-44ea-a0ef-94e4a94dba2f',
  // Sunny Side Clean Team
  'WOwi6fpdaZavuqHU8Rux': '17ab8ca4-ce33-4925-a5dc-1ced6734db34',
  // Puget Sound Cleaners
  'MucxtGIfmvLViGQWD0CG': '7a95286d-4a43-48df-856e-122ee11c3ec9',
  // Mum's Cleaning Services Chicago
  'YVtPYdLotWLwuy5AA8Vv': 'c3be0b24-5bc7-4ff1-ad57-9dc6aeaf0467',
  // Ya'll Maid Austin
  '19jBWYeRsrzDq6Oe1nth': 'b57e3d68-e8ef-4af4-adcc-edfc88b0017b',
  // Rapids Cleaning Services
  '8duUHE4ENvhQTCtg3z6o': '42a1058e-0dbf-4dc8-bed5-d88e9d442d47',
  // Maid Co Cleaning
  'IoU6ToP3okYmCe2CKNly': 'a4f27483-8bda-4ec1-872d-b6b12b6bde0f',
  // Chloe's Cleaning Company
  'sqIAajcvKU6qXyi7CQKO': '47fc4362-655d-4b7d-bbdf-8a73b26edea1',
};

export class GHLService {
  private static recentContactCache = new Map<string, { contactId: string; timestamp: number }>();

  public static cacheContact(
    locationId: string,
    contactId: string,
    info: { leadId?: string; name?: string; email?: string; phone?: string }
  ): void {
    const now = Date.now();
    if (info.leadId && !info.leadId.startsWith('yelp_17')) {
      this.recentContactCache.set(`lead:${locationId}:${info.leadId.trim().toLowerCase()}`, { contactId, timestamp: now });
    }
    if (info.name && info.name.trim().toLowerCase() !== 'yelp customer') {
      this.recentContactCache.set(`name:${locationId}:${info.name.trim().toLowerCase()}`, { contactId, timestamp: now });
    }
    if (info.email) {
      this.recentContactCache.set(`email:${locationId}:${info.email.trim().toLowerCase()}`, { contactId, timestamp: now });
    }
    if (info.phone) {
      const digits = info.phone.replace(/[^0-9]/g, '').slice(-10);
      if (digits.length === 10) {
        this.recentContactCache.set(`phone:${locationId}:${digits}`, { contactId, timestamp: now });
      }
    }
  }

  public static getCachedContact(
    locationId: string,
    info: { leadId?: string; name?: string; email?: string; phone?: string }
  ): string | null {
    const ttl = 60 * 60 * 1000; // 60 minutes
    const now = Date.now();
    const keys: string[] = [];

    if (info.leadId && !info.leadId.startsWith('yelp_17')) {
      keys.push(`lead:${locationId}:${info.leadId.trim().toLowerCase()}`);
    }
    if (info.email) {
      keys.push(`email:${locationId}:${info.email.trim().toLowerCase()}`);
    }
    if (info.phone) {
      const digits = info.phone.replace(/[^0-9]/g, '').slice(-10);
      if (digits.length === 10) keys.push(`phone:${locationId}:${digits}`);
    }
    if (info.name && info.name.trim().toLowerCase() !== 'yelp customer') {
      keys.push(`name:${locationId}:${info.name.trim().toLowerCase()}`);
    }

    for (const k of keys) {
      const entry = this.recentContactCache.get(k);
      if (entry && now - entry.timestamp < ttl) {
        console.log(`[GHLService] Instant cache hit (${k}) -> ${entry.contactId}`);
        return entry.contactId;
      }
    }
    return null;
  }

  private static getAccessToken(locationId?: string): string {
    if (locationId) {
      if (process.env.GHL_TOKENS) {
        try {
          const map = JSON.parse(process.env.GHL_TOKENS);
          if (map[locationId]) return map[locationId];
        } catch (e) {}
      }
      if (process.env[`GHL_TOKEN_${locationId}`]) {
        return process.env[`GHL_TOKEN_${locationId}`]!;
      }
      if (KNOWN_TOKENS[locationId]) {
        return KNOWN_TOKENS[locationId];
      }
    }
    const saved = TokenStore.getTokens();
    if (saved && saved.ghlAccessToken) {
      return saved.ghlAccessToken;
    }
    return config.ghl.accessToken;
  }

  private static getHeaders(locationId?: string) {
    return {
      Authorization: `Bearer ${this.getAccessToken(locationId)}`,
      Version: '2021-07-28',
      'Content-Type': 'application/json',
    };
  }

  /**
   * Search for duplicate contact by email or phone in GHL location
   */
  public static async searchDuplicateContact(
    locationId: string,
    email?: string,
    phone?: string,
    headers?: Record<string, string>
  ): Promise<any> {
    if (!email && !phone) return null;
    const reqHeaders = headers || this.getHeaders(locationId);
    try {
      const searchUrl = `${config.ghl.apiUrl}/contacts/search/duplicate`;
      const params: any = { locationId };
      if (email) params.email = email;
      if (phone) params.number = phone;

      const res = await axios.get(searchUrl, {
        params,
        headers: reqHeaders,
        timeout: 10000,
      });

      return res.data?.contact || null;
    } catch (err: any) {
      console.warn(`[GHLService] searchDuplicateContact note:`, err.response?.data || err.message);
      return null;
    }
  }

  /**
   * Check if payload is a phone availability / phone captured update
   */
  public static isPhoneAvailabilityPayload(payload: Record<string, any>): boolean {
    if (!payload || typeof payload !== 'object') return false;

    // 1. Tags check (string or array)
    const rawTags = Array.isArray(payload.tags)
      ? payload.tags
      : typeof payload.tags === 'string'
        ? payload.tags.split(',')
        : [];
    const normalizedTags = rawTags.map((t: any) => String(t).trim().toLowerCase());

    const hasPhoneTag = normalizedTags.some((t: string) => {
      const norm = t.replace(/[-_]/g, '');
      return norm === 'yelpphonecaptured' || norm === 'phonecaptured' || norm === 'yelpphoneavailability';
    });
    if (hasPhoneTag) return true;

    // 2. Custom fields check
    if (Array.isArray(payload.customFields)) {
      const hasPhoneCf = payload.customFields.some((f: any) => {
        const key = (f.key || f.id || '').toLowerCase().replace(/[-_]/g, '');
        return key.includes('phonecaptured') && f.value !== false && f.value !== 'false' && f.value !== '';
      });
      if (hasPhoneCf) return true;
    }

    // 3. Direct properties / flags
    if (
      payload.yelp_phone_captured ||
      payload['yelp-phone-captured'] ||
      payload.phone_captured ||
      payload.isPhoneAvailability ||
      payload.phoneAvailability ||
      payload.action === 'phone_availability' ||
      payload.type === 'phone_availability' ||
      payload.eventType === 'phone_availability' ||
      payload.event_type === 'phone_availability'
    ) {
      return true;
    }

    // 4. Phone present + No real name + Not a full lead intake (no 'source: yelp' or 'yelp-lead' in tags)
    const hasPhone = Boolean(payload.phone && String(payload.phone).trim());
    if (hasPhone && this.hasNoRealName(payload)) {
      const hasIntakeTag = normalizedTags.some((t: string) => {
        const norm = t.replace(/[\s-_:]/g, '');
        return norm === 'sourceyelp' || norm === 'yelplead';
      });
      if (!hasIntakeTag) {
        return true;
      }
    }

    return false;
  }

  /**
   * Check if payload lacks a real customer name
   */
  public static hasNoRealName(payload: Record<string, any>): boolean {
    if (!payload || typeof payload !== 'object') return true;
    const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
    const rawFirst = typeof payload.firstName === 'string' ? payload.firstName.trim() : '';
    const isGeneric = (s: string) => !s || s.toLowerCase() === 'yelp customer' || s.toLowerCase() === 'yelp' || /@yelp\.com$/i.test(s);
    return isGeneric(rawName) && isGeneric(rawFirst);
  }

  /**
   * Fetch a contact by ID
   */
  public static async getContact(contactId: string, locationId?: string): Promise<any> {
    const locId = locationId || config.ghl.locationId;
    const url = `${config.ghl.apiUrl}/contacts/${contactId}`;
    const res = await axios.get(url, { headers: this.getHeaders(locId), timeout: 10000 });
    return res.data?.contact || null;
  }

  /**
   * Post an inbound message into GHL Conversations
   */
  public static async postInboundMessage(payload: {
    contactId: string;
    message: string;
    leadId: string;
    eventId?: string;
    locationId?: string;
  }): Promise<any> {
    const url = `${config.ghl.apiUrl}/conversations/messages/inbound`;
    const locId = payload.locationId || config.ghl.locationId;

    // 1. If an active conversationProviderId is configured, attempt Custom channel
    if (config.ghl.conversationProviderId && config.ghl.conversationProviderId !== '') {
      try {
        const body: any = {
          type: 'Custom',
          conversationProviderId: config.ghl.conversationProviderId,
          contactId: payload.contactId,
          message: payload.message,
          altId: payload.eventId || payload.leadId,
        };
        const res = await axios.post(url, body, {
          headers: { ...this.getHeaders(locId), Version: '2021-04-15' },
          timeout: 10000,
        });
        return res.data;
      } catch (err: any) {
        // Silently fall back to native Live_Chat channel
      }
    }

    // 2. Default standard: Native Live_Chat channel directly into GHL Conversations
    const fallbackBody: any = {
      type: 'Live_Chat',
      contactId: payload.contactId,
      message: payload.message,
      altId: payload.eventId || payload.leadId,
    };

    const res = await axios.post(url, fallbackBody, {
      headers: { ...this.getHeaders(locId), Version: '2021-04-15' },
      timeout: 10000,
    });

    return res.data;
  }

  /**
   * Explicitly apply tags via /contacts/:id/tags and enroll in Master Intake workflow
   * Runs after a brief delay so any initial inbound message bubble is posted first
   * without triggering 'Stop on Response' prematurely.
   */
  public static triggerTagsAndWorkflow(contactId: string, locationId: string, tags: string[] = ['source: yelp', 'yelp-lead']): void {
    const headers = this.getHeaders(locationId);
    setTimeout(async () => {
      try {
        const tagsToApply = [...tags];
        if (locationId === '19jBWYeRsrzDq6Oe1nth' && !tagsToApply.includes('yelp lead')) {
          tagsToApply.push('yelp lead');
        }
        await axios.post(
          `${config.ghl.apiUrl}/contacts/${contactId}/tags`,
          { tags: tagsToApply },
          { headers }
        );
      } catch (e: any) {
        console.warn(`[GHLService] Post-creation tag apply note for ${contactId}:`, e.response?.data || e.message);
      }

      const workflowId = KNOWN_INTAKE_WORKFLOWS[locationId];
      if (workflowId) {
        try {
          await axios.post(
            `${config.ghl.apiUrl}/contacts/${contactId}/workflow/${workflowId}`,
            {},
            { headers }
          );
          console.log(`[GHLService] Enrolled contact ${contactId} into intake workflow ${workflowId} (loc: ${locationId})`);
        } catch (e: any) {
          console.warn(`[GHLService] Workflow enrollment note for ${contactId}:`, e.response?.data || e.message);
        }
      }
    }, 2500);

    // Schedule automated duplicate reconciliation 15s after intake
    // Once GHL Elasticsearch indexing finishes, checks if a twin duplicate exists and auto-merges
    setTimeout(async () => {
      try {
        await GHLService.reconcileDuplicatesForLead(contactId, locationId);
      } catch (e: any) {
        console.warn(`[GHLService] Post-intake duplicate reconciliation note for ${contactId}:`, e.message);
      }
    }, 15000);
  }

  /**
   * Automated Post-Intake Duplicate Reconciler
   * Checks if an identical contact was created during the race condition window
   * and cleanly deletes the duplicate contact and opportunity.
   */
  public static async reconcileDuplicatesForLead(primaryContactId: string, locationId: string): Promise<void> {
    const headers = this.getHeaders(locationId);
    try {
      const contact = await this.getContact(primaryContactId, locationId);
      if (!contact) return;

      const leadIdField = (contact.customFields || []).find((f: any) =>
        f.key === 'yelp_lead_id' || f.key === 'contact.yelp_lead_id' || (typeof f.value === 'string' && f.value.length > 15 && !f.value.includes(' '))
      );
      const leadId = (leadIdField?.value || '').trim().toLowerCase();
      const rawName = (contact.contactName || `${contact.firstName || ''} ${contact.lastName || ''}`).trim();
      const cleanName = rawName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

      // Scan 25 most recent contacts
      const res = await axios.get(`${config.ghl.apiUrl}/contacts/`, {
        params: { locationId, limit: 25 },
        headers,
      });
      const recentContacts: any[] = res.data?.contacts || [];

      // Find twin duplicate created within 10 minutes of this contact
      const primaryCreated = new Date(contact.dateAdded).getTime();
      const duplicates = recentContacts.filter((c: any) => {
        if (c.id === primaryContactId) return false;
        const otherCreated = new Date(c.dateAdded).getTime();
        const diffMinutes = Math.abs(otherCreated - primaryCreated) / (60 * 1000);
        if (diffMinutes > 10) return false;

        const otherLeadField = (c.customFields || []).find((f: any) =>
          f.key === 'yelp_lead_id' || f.key === 'contact.yelp_lead_id' || (typeof f.value === 'string' && f.value.length > 15 && !f.value.includes(' '))
        );
        const otherLeadId = (otherLeadField?.value || '').trim().toLowerCase();
        const otherCleanName = (c.contactName || `${c.firstName || ''} ${c.lastName || ''}`).replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

        const matchLeadId = leadId && otherLeadId && (leadId === otherLeadId || c.email?.toLowerCase().includes(leadId));
        const matchName = cleanName && otherCleanName && cleanName === otherCleanName && cleanName.length > 2;

        return matchLeadId || matchName;
      });

      if (duplicates.length === 0) return;

      console.log(`[Auto-Reconcile] Detected ${duplicates.length} twin duplicate(s) for ${rawName} (${primaryContactId}) in loc ${locationId}`);

      const isRealYelpRelayEmail = (e?: string | null): boolean =>
        typeof e === 'string' && /^leadsapi\+[0-9a-f]{32}@messaging\.yelp\.com$/i.test(e.trim());

      for (const dup of duplicates) {
        // Decide which contact to keep: always prefer a valid 32-char hex Yelp relay email,
        // otherwise fall back to whichever contact has more messages
        try {
          const primaryHasRealEmail = isRealYelpRelayEmail(contact.email);
          const dupHasRealEmail = isRealYelpRelayEmail(dup.email);

          let discardId = dup.id;
          if (primaryHasRealEmail && !dupHasRealEmail) {
            discardId = dup.id;
            console.log(`[Auto-Reconcile] Preserving primary contact ${primaryContactId} (has valid 32-char hex Yelp relay email); discarding ${dup.id}`);
          } else if (dupHasRealEmail && !primaryHasRealEmail) {
            discardId = primaryContactId;
            console.log(`[Auto-Reconcile] Preserving duplicate contact ${dup.id} (has valid 32-char hex Yelp relay email); discarding ${primaryContactId}`);
          } else {
            const dupConvRes = await axios.get(`${config.ghl.apiUrl}/conversations/search?locationId=${locationId}&contactId=${dup.id}`, { headers });
            const primaryConvRes = await axios.get(`${config.ghl.apiUrl}/conversations/search?locationId=${locationId}&contactId=${primaryContactId}`, { headers });
            const dupConv = dupConvRes.data?.conversations?.[0];
            const primaryConv = primaryConvRes.data?.conversations?.[0];

            let dupMsgsCount = 0;
            let primaryMsgsCount = 0;
            if (dupConv?.id) {
              const m = await axios.get(`${config.ghl.apiUrl}/conversations/${dupConv.id}/messages`, { headers });
              dupMsgsCount = m.data?.messages?.messages?.length || 0;
            }
            if (primaryConv?.id) {
              const m = await axios.get(`${config.ghl.apiUrl}/conversations/${primaryConv.id}/messages`, { headers });
              primaryMsgsCount = m.data?.messages?.messages?.length || 0;
            }

            if (dupMsgsCount > primaryMsgsCount) {
              discardId = primaryContactId;
              console.log(`[Auto-Reconcile] Duplicate ${dup.id} has more messages (${dupMsgsCount} vs ${primaryMsgsCount}), swapping discard target to ${primaryContactId}`);
            }
          }

          // Delete duplicate opportunity
          const oppRes = await axios.get(`${config.ghl.apiUrl}/opportunities/search?location_id=${locationId}&contact_id=${discardId}`, { headers });
          for (const opp of oppRes.data?.opportunities || []) {
            await axios.delete(`${config.ghl.apiUrl}/opportunities/${opp.id}`, { headers });
            console.log(`[Auto-Reconcile] Removed duplicate opportunity ${opp.id} for contact ${discardId}`);
          }

          // Delete duplicate contact card
          await axios.delete(`${config.ghl.apiUrl}/contacts/${discardId}`, { headers });
          console.log(`[Auto-Reconcile] ✅ Successfully removed twin duplicate contact ${discardId}`);
        } catch (err: any) {
          console.warn(`[Auto-Reconcile] Failed to clean duplicate contact ${dup.id}:`, err.message);
        }
      }
    } catch (e: any) {
      console.warn(`[Auto-Reconcile] Error during lead duplicate reconciliation:`, e.message);
    }
  }

  /**
   * Update custom fields on an existing GHL contact via PUT /contacts/:contactId
   */
  public static async updateContactCustomFields(
    contactId: string,
    locationId: string,
    customFields: Array<{ id?: string; key?: string; value: any }>
  ): Promise<boolean> {
    if (!contactId || !Array.isArray(customFields) || customFields.length === 0) {
      return false;
    }

    const filtered = customFields.filter(
      (f) => f && (f.key || f.id) && f.value !== undefined && f.value !== null && String(f.value).trim() !== ''
    );
    if (filtered.length === 0) {
      return false;
    }

    try {
      await axios.put(
        `${config.ghl.apiUrl}/contacts/${contactId}`,
        { customFields: filtered },
        { headers: this.getHeaders(locationId), timeout: 10000 }
      );
      console.log(`[GHLService] Updated ${filtered.length} custom field(s) on contact ${contactId} (loc: ${locationId})`);
      return true;
    } catch (err: any) {
      console.warn(`[GHLService] Failed to update custom fields on contact ${contactId}:`, err.response?.data || err.message);
      return false;
    }
  }

  /**
   * Resolve an existing contact ID across cache, recent contacts, duplicate search, and name search
   */
  private static async resolveExistingContactId(
    locId: string,
    headers: Record<string, string>,
    details: {
      name?: string;
      email?: string;
      phone?: string;
      leadId: string;
      customFields?: Array<{ id?: string; key?: string; value: any }>;
    }
  ): Promise<string | null> {
    // 0. Zero-latency in-memory cache check (bypasses GHL's 10-15s Elasticsearch indexing delay)
    const cachedId = this.getCachedContact(locId, details);
    if (cachedId) {
      return cachedId;
    }

    // 1. First priority: Scan 50 most recent contacts directly
    // Matches by exact Yelp Lead ID in custom fields OR by exact full name on recent Yelp leads
    try {
      const recentRes = await axios.get(`${config.ghl.apiUrl}/contacts/`, {
        params: { locationId: locId, limit: 50 },
        headers,
        timeout: 10000,
      });
      const recentContacts: any[] = recentRes.data?.contacts || [];

      if (details.leadId) {
        const targetLeadId = details.leadId.trim().toLowerCase();
        const matchedByLeadId = recentContacts.find((c: any) =>
          c.customFields?.some((f: any) => typeof f.value === 'string' && f.value.trim().toLowerCase() === targetLeadId) ||
          (c.email && c.email.toLowerCase().includes(targetLeadId))
        );
        if (matchedByLeadId?.id) {
          console.log(`[GHLService] Matched contact by customField/email yelp_lead_id "${details.leadId}" in location ${locId} -> ${matchedByLeadId.id}`);
          return matchedByLeadId.id;
        }
      }

      if (details.name && details.name !== 'Yelp Customer') {
        const cleanTarget = details.name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const tenMinsAgo = Date.now() - 10 * 60 * 1000;

        const matchedByRecentName = recentContacts.find((c: any) => {
          const full = (c.contactName || `${c.firstName || ''} ${c.lastName || ''}`);
          const cleanFull = full.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
          const isNameMatch = cleanFull === cleanTarget && cleanTarget.length > 2;

          const created = c.dateAdded ? new Date(c.dateAdded).getTime() : 0;
          const isWithinWindow = created >= tenMinsAgo;

          return isNameMatch && isWithinWindow;
        });

        if (matchedByRecentName?.id) {
          console.log(`[GHLService] Matched recent contact by name & time window "${details.name}" (${matchedByRecentName.dateAdded}) in location ${locId} -> ${matchedByRecentName.id}`);
          return matchedByRecentName.id;
        }
      }

      // Check 3: Customer notes/request or questionnaire fingerprint matching (created within last 30 minutes)
      const incomingNotesField = details.customFields?.find((f: any) =>
        f.key === 'yelp_notes__customer_request' || f.id === 'DgCDxzJcWvEs7qjpxzbg'
      );
      const incomingNotes = incomingNotesField?.value;
      if (incomingNotes && typeof incomingNotes === 'string' && incomingNotes.length > 20) {
        const cleanIncoming = incomingNotes.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const thirtyMinsAgo = Date.now() - 30 * 60 * 1000;

        const matchedByNotes = recentContacts.find((c: any) => {
          const created = c.dateAdded ? new Date(c.dateAdded).getTime() : 0;
          if (created < thirtyMinsAgo) return false;

          const existingNoteField = c.customFields?.find((f: any) =>
            f.id === 'DgCDxzJcWvEs7qjpxzbg' || (typeof f.value === 'string' && f.value.length > 20)
          );
          if (!existingNoteField?.value || typeof existingNoteField.value !== 'string') return false;

          const cleanExisting = existingNoteField.value.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
          return (
            (cleanExisting.includes(cleanIncoming) || cleanIncoming.includes(cleanExisting)) &&
            Math.min(cleanExisting.length, cleanIncoming.length) > 25
          );
        });

        if (matchedByNotes?.id) {
          console.log(`[GHLService] Matched recent contact by customer request notes fingerprint in location ${locId} -> ${matchedByNotes.id}`);
          return matchedByNotes.id;
        }
      }
    } catch (err) {
      // Continue to next tier
    }

    // 2. Search by email or phone (GET /contacts/search/duplicate)
    if (details.email || details.phone) {
      const dupContact = await this.searchDuplicateContact(locId, details.email, details.phone, headers);
      if (dupContact?.id) {
        return dupContact.id;
      }
    }

    // 3. Search by Name across existing indexed contacts in the location
    if (details.name && details.name !== 'Yelp Customer') {
      try {
        const queryTerm = details.name.trim();
        const queryRes = await axios.get(`${config.ghl.apiUrl}/contacts/`, {
          params: {
            locationId: locId,
            query: queryTerm,
          },
          headers,
          timeout: 10000,
        });
        const match = queryRes.data?.contacts?.find((c: any) => {
          const hasMatchingLeadId = details.leadId && c.customFields?.some((f: any) => f.value === details.leadId);
          const hasMatchingName = details.name && (
            (c.contactName && c.contactName.toLowerCase() === details.name.toLowerCase()) ||
            (c.firstName && c.firstName.toLowerCase() === details.name.split(' ')[0].toLowerCase())
          );
          return hasMatchingLeadId || hasMatchingName;
        });

        if (match?.id) {
          console.log(`[GHLService] Matched contact by leadId/name "${details.leadId || details.name}" in location ${locId} -> ${match.id}`);
          return match.id;
        }
      } catch (err) {
        // Proceed to create if search finds no match
      }
    }

    return null;
  }

  /**
   * Find an existing contact or create one if not found
   */
  public static async findOrCreateContact(details: {
    name?: string;
    email?: string;
    phone?: string;
    leadId: string;
    source?: string;
    locationId?: string;
    isNewLead?: boolean;
    customFields?: Array<{ id?: string; key?: string; value: any }>;
  }): Promise<string> {
    const locId = details.locationId || config.ghl.locationId;
    const headers = this.getHeaders(locId);

    const existingContactId = await this.resolveExistingContactId(locId, headers, details);
    if (existingContactId) {
      this.cacheContact(locId, existingContactId, details);
      if (details.customFields && details.customFields.length > 0) {
        await this.updateContactCustomFields(existingContactId, locId, details.customFields);
      }
      return existingContactId;
    }

    // 4. Create new contact
    if (this.isPhoneAvailabilityPayload(details as any) && this.hasNoRealName(details as any)) {
      console.warn(
        `[Guardrail Blocked] Prevented orphan contact creation for ${details.email} in location ${locId}: phone-availability payload has no matching existing contact and no name.`
      );
      return '';
    }

    const createUrl = `${config.ghl.apiUrl}/contacts/`;
    const names = (details.name || 'Yelp Customer').split(' ');
    const firstName = names[0];
    const lastName = names.slice(1).join(' ') || '(Yelp)';

    const mergedCustomFields: Array<{ id?: string; key?: string; value: any }> = [];
    const seenKeys = new Set<string>();
    for (const cf of details.customFields || []) {
      const identifier = cf.key || cf.id;
      if (identifier && !seenKeys.has(identifier)) {
        seenKeys.add(identifier);
        mergedCustomFields.push(cf);
      }
    }
    if (details.leadId && !seenKeys.has('yelp_lead_id')) {
      mergedCustomFields.unshift({ key: 'yelp_lead_id', value: details.leadId });
    }

    const createPayload: any = {
      locationId: locId,
      name: `${firstName} ${lastName}`.trim(),
      firstName,
      lastName,
      email: details.email,
      phone: details.phone,
      source: details.source || 'Yelp',
      tags: ['source: yelp', 'yelp-lead'],
      customFields: mergedCustomFields,
    };

    try {
      const createRes = await axios.post(createUrl, createPayload, {
        headers,
        timeout: 10000,
      });
      const newContactId = createRes.data?.contact?.id;
      if (newContactId) {
        this.cacheContact(locId, newContactId, details);
        this.triggerTagsAndWorkflow(newContactId, locId, ['source: yelp', 'yelp-lead']);
      }
      return newContactId;
    } catch (err: any) {
      // If contact already exists in GHL, reuse matching contactId and sync custom fields
      if (err.response?.data?.meta?.contactId) {
        const existingId = err.response.data.meta.contactId;
        console.log(`[GHLService] Contact exists (${existingId}), reusing existing contact.`);
        this.cacheContact(locId, existingId, details);
        if (details.customFields && details.customFields.length > 0) {
          await this.updateContactCustomFields(existingId, locId, details.customFields);
        }
        return existingId;
      }
      throw err;
    }
  }

  /**
   * Automatically create an opportunity in the dedicated Yelp pipeline for new leads
   */
  public static async createOpportunity(params: {
    contactId: string;
    name: string;
    locationId?: string;
  }): Promise<string | null> {
    const locId = params.locationId || config.ghl.locationId;
    const pipelineConfig = KNOWN_PIPELINES[locId];
    if (!pipelineConfig) {
      console.log(`[GHLService] No dedicated Yelp pipeline configured for location ${locId}, skipping opportunity creation.`);
      return null;
    }

    try {
      // Deduplication check: Check if an opportunity already exists for this contact in this pipeline
      const searchUrl = `${config.ghl.apiUrl}/opportunities/search`;
      const searchRes = await axios.get(searchUrl, {
        params: {
          location_id: locId,
          contact_id: params.contactId,
        },
        headers: this.getHeaders(locId),
        timeout: 10000,
      });

      const existingOpp = searchRes.data?.opportunities?.find(
        (o: any) => o.pipelineId === pipelineConfig.pipelineId
      );
      if (existingOpp) {
        console.log(`[GHLService] Opportunity ${existingOpp.id} already exists for contact ${params.contactId} in pipeline ${pipelineConfig.pipelineId}. Skipping duplicate creation.`);
        return existingOpp.id;
      }

      const oppUrl = `${config.ghl.apiUrl}/opportunities/`;
      const res = await axios.post(oppUrl, {
        pipelineId: pipelineConfig.pipelineId,
        locationId: locId,
        name: `Yelp - ${params.name}`,
        pipelineStageId: pipelineConfig.stageId,
        status: 'open',
        contactId: params.contactId,
      }, {
        headers: this.getHeaders(locId),
        timeout: 10000,
      });

      const oppId = res.data?.opportunity?.id;
      console.log(`[GHLService] Created opportunity ${oppId} in pipeline ${pipelineConfig.pipelineId} -> ${pipelineConfig.stageId}`);
      return oppId;
    } catch (err: any) {
      console.error('[GHLService] Failed to create opportunity:', err.response?.data || err.message);
      return null;
    }
  }

  /**
   * Inject a clean summary inbound chat bubble into GHL Conversations if none exists
   * Acts as a safety net if Zap 3 (email forwarding) is delayed or not configured
   */
  public static async ensureInboundSurveySummary(
    contactId: string,
    locationId: string,
    payload: Record<string, any>,
    leadId?: string
  ): Promise<void> {
    const headers = this.getHeaders(locationId);
    try {
      // 1. Check if conversation already has messages
      const convRes = await axios.get(`${config.ghl.apiUrl}/conversations/search`, {
        params: { locationId, contactId },
        headers,
        timeout: 10000,
      });
      const convs = convRes.data?.conversations || [];
      if (convs.length > 0) {
        const convId = convs[0].id;
        const msgsRes = await axios.get(`${config.ghl.apiUrl}/conversations/${convId}/messages`, {
          headers,
          timeout: 10000,
        });
        const msgs = msgsRes.data?.messages?.messages || [];
        const hasExistingYelpBubble = msgs.some((m: any) =>
          (m.body && (m.body.includes('New Yelp Lead:') || m.body.toLowerCase().includes('yelp')))
        );
        if (hasExistingYelpBubble) {
          return;
        }
      }

      // 2. Format survey answers cleanly
      const name = payload.name || `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || 'Yelp Customer';
      const customFields: any[] = Array.isArray(payload.customFields) ? payload.customFields : [];

      const getFieldValue = (keyPattern: RegExp): string | undefined => {
        const f = customFields.find((cf: any) => keyPattern.test(cf.key || cf.id || ''));
        return f?.value ? String(f.value).trim() : undefined;
      };

      const service = getFieldValue(/service/i) || payload.yelp_service_type;
      const bedrooms = getFieldValue(/bedroom/i) || payload.yelp_bedrooms;
      const bathrooms = getFieldValue(/bathroom/i) || payload.yelp_bathrooms;
      const frequency = getFieldValue(/frequency/i) || payload.yelp_cleaning_frequency;
      const notes = getFieldValue(/notes|customer_request/i) || payload.yelp_notes__customer_request || payload.notes;

      const lines: string[] = [`New Yelp Lead: ${name}`];
      if (service) lines.push(`• Service: ${service}`);
      if (bedrooms && bathrooms) {
        lines.push(`• Size: ${bedrooms} bedroom${bedrooms !== '1' ? 's' : ''} / ${bathrooms} bathroom${bathrooms !== '1' ? 's' : ''}`);
      } else {
        if (bedrooms) lines.push(`• Bedrooms: ${bedrooms}`);
        if (bathrooms) lines.push(`• Bathrooms: ${bathrooms}`);
      }
      if (frequency) lines.push(`• Frequency: ${frequency}`);
      if (notes) {
        const cleanNotes = notes.split('\n\n').map((q: string) => q.replace(/\n/g, ' ').trim()).filter(Boolean);
        for (const q of cleanNotes) {
          lines.push(`• ${q}`);
        }
      }
      if (payload.phone) lines.push(`• Phone: ${payload.phone}`);

      const summaryMessage = lines.join('\n');
      await this.postInboundMessage({
        contactId,
        message: summaryMessage,
        leadId: leadId || `yelp_summary_${contactId}`,
        locationId,
      });
      console.log(`[GHLService] Successfully injected fallback survey summary chat bubble for contact ${contactId} (loc: ${locationId})`);
    } catch (e: any) {
      console.warn(`[GHLService] Fallback survey summary bubble note:`, e.message);
    }
  }

  /**
   * Smart Upsert: Reconciles by Yelp Lead ID first, or falls back to sanitized GHL /contacts/upsert
   */
  public static async smartUpsertContact(
    payload: Record<string, any>,
    leadId?: string,
    authHeader?: string
  ): Promise<string | null> {
    const locId = payload.locationId || config.ghl.locationId;
    const headers = (authHeader && !KNOWN_TOKENS[locId])
      ? { Authorization: authHeader.startsWith('Bearer ') ? authHeader : `Bearer ${authHeader}`, Version: '2021-07-28', 'Content-Type': 'application/json' }
      : this.getHeaders(locId);

    const isPhonePayload = this.isPhoneAvailabilityPayload(payload);
    const hasYelpIntake = Array.isArray(payload.tags) && payload.tags.some((t: string) => /yelp[-_ ]?lead/i.test(t) || /source:?\s*yelp/i.test(t));

    const postProcessYelpIntake = (cid: string) => {
      if (!isPhonePayload && hasYelpIntake) {
        this.triggerTagsAndWorkflow(cid, locId, payload.tags);
        this.createOpportunity({
          contactId: cid,
          name: payload.name || `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || 'Yelp Customer',
          locationId: locId,
        }).catch(e => console.warn('[GHLService] Auto opp creation note:', e.message));
      }
    };

    // 0. Zero-latency in-memory cache check (bypasses GHL's 10-15s Elasticsearch indexing delay)
    const cacheInfo = {
      leadId,
      name: payload.name || `${payload.firstName || ''} ${payload.lastName || ''}`.trim(),
      email: payload.email,
      phone: payload.phone,
    };
    const cachedId = this.getCachedContact(locId, cacheInfo);
    if (cachedId) {
      try {
        const updateBody: Record<string, any> = {};
        if (payload.phone) updateBody.phone = payload.phone;
        if (payload.name && !this.hasNoRealName(payload)) updateBody.name = payload.name;
        if (payload.firstName && !this.hasNoRealName(payload)) updateBody.firstName = payload.firstName;
        if (payload.lastName) updateBody.lastName = payload.lastName;
        if (Array.isArray(payload.customFields) && payload.customFields.length > 0) {
          updateBody.customFields = payload.customFields;
        }
        await axios.put(`${config.ghl.apiUrl}/contacts/${cachedId}`, updateBody, { headers, timeout: 10000 });
        if (Array.isArray(payload.tags) && payload.tags.length > 0) {
          await axios.post(
            `${config.ghl.apiUrl}/contacts/${cachedId}/tags`,
            { tags: payload.tags },
            { headers, timeout: 10000 }
          );
        }
        this.cacheContact(locId, cachedId, cacheInfo);
        console.log(`[GHLService] SmartUpsert updated cached contact ${cachedId}`);
        postProcessYelpIntake(cachedId);
        return cachedId;
      } catch (e) {
        // Fall through if cached contact update fails
      }
    }

    // 1. Try matching existing contact by Yelp Lead ID inside customFields across recent contacts
    if (leadId) {
      try {
        const queryRes = await axios.get(`${config.ghl.apiUrl}/contacts/`, {
          params: { locationId: locId, limit: 50 },
          headers,
          timeout: 10000,
        });
        const targetLeadId = leadId.trim().toLowerCase();
        const match = (queryRes.data?.contacts || []).find((c: any) =>
          c.customFields?.some((f: any) => typeof f.value === 'string' && f.value.trim().toLowerCase() === targetLeadId) ||
          (c.email && c.email.toLowerCase().includes(targetLeadId))
        );
        if (match?.id) {
          const updateBody: Record<string, any> = {};
          if (payload.phone) updateBody.phone = payload.phone;
          if (payload.name && !this.hasNoRealName(payload)) updateBody.name = payload.name;
          if (payload.firstName && !this.hasNoRealName(payload)) updateBody.firstName = payload.firstName;
          if (payload.lastName) updateBody.lastName = payload.lastName;
          if (!match.email && payload.email) updateBody.email = payload.email;
          if (Array.isArray(payload.customFields) && payload.customFields.length > 0) {
            updateBody.customFields = payload.customFields;
          }

          await axios.put(`${config.ghl.apiUrl}/contacts/${match.id}`, updateBody, { headers, timeout: 10000 });

          if (Array.isArray(payload.tags) && payload.tags.length > 0) {
            await axios.post(
              `${config.ghl.apiUrl}/contacts/${match.id}/tags`,
              { tags: payload.tags },
              { headers, timeout: 10000 }
            );
          }
          this.cacheContact(locId, match.id, cacheInfo);
          console.log(`[GHLService] SmartUpsert updated existing contact ${match.id} by leadId ${leadId}`);
          postProcessYelpIntake(match.id);
          return match.id;
        }

        // Secondary check in queryRes: same normalized name created in last 10 minutes
        const candidateName = payload.name || `${payload.firstName || ''} ${payload.lastName || ''}`.trim();
        if (candidateName && !this.hasNoRealName(payload)) {
          const cleanTarget = candidateName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
          const tenMinsAgo = Date.now() - 10 * 60 * 1000;
          const nameMatch = (queryRes.data?.contacts || []).find((c: any) => {
            const full = (c.contactName || `${c.firstName || ''} ${c.lastName || ''}`);
            const cleanFull = full.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
            const created = c.dateAdded ? new Date(c.dateAdded).getTime() : 0;
            return cleanFull === cleanTarget && cleanTarget.length > 2 && created >= tenMinsAgo;
          });
          if (nameMatch?.id) {
            const updateBody: Record<string, any> = {};
            if (payload.phone) updateBody.phone = payload.phone;
            if (Array.isArray(payload.customFields) && payload.customFields.length > 0) {
              updateBody.customFields = payload.customFields;
            }
            await axios.put(`${config.ghl.apiUrl}/contacts/${nameMatch.id}`, updateBody, { headers, timeout: 10000 });
            this.cacheContact(locId, nameMatch.id, cacheInfo);
            console.log(`[GHLService] SmartUpsert matched recent contact ${nameMatch.id} by name & time window "${candidateName}"`);
            postProcessYelpIntake(nameMatch.id);
            return nameMatch.id;
          }
        }

        // Tertiary check in queryRes: same customer request notes / questionnaire fingerprint
        const incomingNotesField = Array.isArray(payload.customFields)
          ? payload.customFields.find((f: any) => f.key === 'yelp_notes__customer_request' || f.id === 'DgCDxzJcWvEs7qjpxzbg')
          : undefined;
        const incomingNotes = incomingNotesField?.value;
        if (incomingNotes && typeof incomingNotes === 'string' && incomingNotes.length > 20) {
          const cleanIncoming = incomingNotes.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
          const thirtyMinsAgo = Date.now() - 30 * 60 * 1000;
          const notesMatch = (queryRes.data?.contacts || []).find((c: any) => {
            const created = c.dateAdded ? new Date(c.dateAdded).getTime() : 0;
            if (created < thirtyMinsAgo) return false;
            const existingNote = c.customFields?.find((f: any) =>
              f.id === 'DgCDxzJcWvEs7qjpxzbg' || (typeof f.value === 'string' && f.value.length > 20)
            );
            if (!existingNote?.value || typeof existingNote.value !== 'string') return false;
            const cleanExisting = existingNote.value.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
            return (
              (cleanExisting.includes(cleanIncoming) || cleanIncoming.includes(cleanExisting)) &&
              Math.min(cleanExisting.length, cleanIncoming.length) > 25
            );
          });
          if (notesMatch?.id) {
            const updateBody: Record<string, any> = {};
            if (payload.phone) updateBody.phone = payload.phone;
            if (Array.isArray(payload.customFields) && payload.customFields.length > 0) {
              updateBody.customFields = payload.customFields;
            }
            await axios.put(`${config.ghl.apiUrl}/contacts/${notesMatch.id}`, updateBody, { headers, timeout: 10000 });
            this.cacheContact(locId, notesMatch.id, cacheInfo);
            console.log(`[GHLService] SmartUpsert matched recent contact ${notesMatch.id} by notes fingerprint`);
            postProcessYelpIntake(notesMatch.id);
            return notesMatch.id;
          }
        }
      } catch (e) {
        // Fall through to next tier
      }
    }

    // 2. If email is missing (Yelp sent "Temporary Email: No data") and no leadId matched,
    // check if there is a recent Yelp contact (created in the last 30 mins) that still has no phone number
    if (!payload.email && payload.phone) {
      try {
        const recentRes = await axios.get(`${config.ghl.apiUrl}/contacts/`, {
          params: { locationId: locId, query: 'leadsapi', limit: 10 },
          headers,
          timeout: 10000,
        });
        const thirtyMinsAgo = Date.now() - 30 * 60 * 1000;
        const recentUnphoned = (recentRes.data?.contacts || []).find((c: any) => {
          const created = c.dateAdded ? new Date(c.dateAdded).getTime() : 0;
          return !c.phone && created >= thirtyMinsAgo;
        });

        if (recentUnphoned?.id) {
          const updateBody: Record<string, any> = { phone: payload.phone };
          if (Array.isArray(payload.customFields) && payload.customFields.length > 0) {
            updateBody.customFields = payload.customFields;
          }
          await axios.put(`${config.ghl.apiUrl}/contacts/${recentUnphoned.id}`, updateBody, { headers, timeout: 10000 });
          if (Array.isArray(payload.tags) && payload.tags.length > 0) {
            await axios.post(
              `${config.ghl.apiUrl}/contacts/${recentUnphoned.id}/tags`,
              { tags: payload.tags },
              { headers, timeout: 10000 }
            );
          }
          this.cacheContact(locId, recentUnphoned.id, cacheInfo);
          console.log(`[GHLService] SmartUpsert matched recent un-phoned Yelp contact ${recentUnphoned.id}`);
          postProcessYelpIntake(recentUnphoned.id);
          return recentUnphoned.id;
        }
      } catch (e) {
        // Fall through to duplicate lookup
      }
    }

    // 3. Search for existing contact by email or phone via duplicate search API
    let matchedExistingContact: any = null;
    if (payload.email) {
      matchedExistingContact = await this.searchDuplicateContact(locId, payload.email, undefined, headers);
    }
    if (!matchedExistingContact?.id && payload.phone) {
      matchedExistingContact = await this.searchDuplicateContact(locId, undefined, payload.phone, headers);
    }

    if (matchedExistingContact?.id) {
      const matchedId = matchedExistingContact.id;
      const updateBody: Record<string, any> = {};
      if (payload.phone) updateBody.phone = payload.phone;
      if (payload.name && !this.hasNoRealName(payload)) updateBody.name = payload.name;
      if (payload.firstName && !this.hasNoRealName(payload)) updateBody.firstName = payload.firstName;
      if (payload.lastName) updateBody.lastName = payload.lastName;
      if (!matchedExistingContact.email && payload.email) updateBody.email = payload.email;
      if (Array.isArray(payload.customFields) && payload.customFields.length > 0) {
        updateBody.customFields = payload.customFields;
      }

      await axios.put(`${config.ghl.apiUrl}/contacts/${matchedId}`, updateBody, { headers, timeout: 10000 });
      if (Array.isArray(payload.tags) && payload.tags.length > 0) {
        await axios.post(
          `${config.ghl.apiUrl}/contacts/${matchedId}/tags`,
          { tags: payload.tags },
          { headers, timeout: 10000 }
        );
      }
      this.cacheContact(locId, matchedId, cacheInfo);
      console.log(`[GHLService] SmartUpsert updated existing contact ${matchedId} matched by duplicate search`);
      postProcessYelpIntake(matchedId);
      return matchedId;
    }

    // 4. Defensive Guardrail: Prevent orphan contact creation for phone-availability / no-name payloads
    const noName = this.hasNoRealName(payload);

    if (isPhonePayload && noName) {
      console.warn(
        `[Guardrail Blocked] Prevented orphan contact creation for ${payload.email} in location ${locId}: phone-availability payload has no matching existing contact and no name.`
      );
      return null;
    }

    // 5. Native GHL /contacts/upsert with sanitized payload (uses email if present, or phone if email was empty)
    const res = await axios.post(`${config.ghl.apiUrl}/contacts/upsert`, payload, { headers, timeout: 10000 });
    const contactId = res.data?.contact?.id;
    if (contactId) {
      this.cacheContact(locId, contactId, cacheInfo);
      postProcessYelpIntake(contactId);
    }
    return contactId || null;
  }
}


