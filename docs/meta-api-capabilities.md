# Scout Meta API Capability Map

This document records the capabilities currently enabled or available in the Scout Meta Developer app and translates them into implementation areas for Scout.

The Meta dashboard currently shows these use cases:

1. Create and manage ads with Marketing API
2. Measure ad performance data with Marketing API
3. Capture and manage ad leads with Marketing API
4. Create and manage app ads with Meta Ads Manager
5. Access the Threads API
6. Manage messaging and content on Instagram
7. Connect with customers through WhatsApp
8. Engage with customers on Messenger from Meta
9. Create and manage ads with Ads MCP Server

The app is currently unpublished, so the first implementation phase should use Meta app roles and test assets. Production access to advanced permissions and features may require App Review and Business Verification.

## 1. Create and manage ads with Marketing API

### Purpose

Allows Scout to create, edit, pause, resume, duplicate, and inspect paid advertising campaigns across Meta advertising accounts.

### Scout features enabled

- Campaign creation and editing
- Campaign, ad set, and ad hierarchy management
- Objective, budget, schedule, targeting, placement, and creative configuration
- Draft campaign workflows before publishing
- Pause/resume controls
- Campaign duplication for testing
- Campaign status and delivery monitoring

### Main Meta concepts

Meta ads are organized as:

```text
Ad Account
└── Campaign
    └── Ad Set
        └── Ad
            └── Creative
```

Scout should preserve this hierarchy in its internal model instead of treating an ad as a single flat record.

### Likely permissions and prerequisites

- A Meta Business account
- An ad account connected to the business
- A user with sufficient ad account access
- `ads_management`
- `ads_read` for reading existing campaigns
- `business_management` where business asset discovery is required

### Scout implementation notes

Do not expose Meta access tokens in the browser. OAuth callbacks should exchange and store tokens on the server. The UI should call Scout server routes, and those routes should call Meta’s Graph API.

## 2. Measure ad performance data with Marketing API

### Purpose

Provides reporting data for campaigns, ad sets, ads, creatives, and breakdowns such as placement, device, age, gender, geography, and time.

### Scout features enabled

- Spend and budget reporting
- Impressions, reach, clicks, CTR, CPC, CPM, conversions, and cost per result
- Campaign comparison over time
- Date-range filtering
- Account, campaign, ad set, and ad-level reporting
- Placement and audience breakdowns
- Performance dashboards and exportable reports

### Important reporting considerations

- Metrics are date-range dependent.
- Attribution settings affect conversions and cost metrics.
- Some breakdown combinations are incompatible.
- Reporting data may be delayed or revised.
- Scout should store the requested date range and attribution context alongside cached results.

### Scout data model suggestion

```text
ad_insights
- id
- social_account_id
- ad_account_id
- object_level       -- account, campaign, ad_set, ad
- object_id
- date_start
- date_stop
- spend
- impressions
- reach
- clicks
- conversions
- ctr
- cpc
- cpm
- raw_payload
- synced_at
```

## 3. Capture and manage ad leads with Marketing API

### Purpose

Allows Scout to collect leads generated through Meta lead ads and move them into a sales or outreach workflow.

### Scout features enabled

- Lead form discovery
- Lead retrieval
- Lead status tracking
- Lead assignment
- Lead qualification
- Lead notes and follow-up tasks
- Lead export to CRM or internal pipeline
- Webhook-driven new lead notifications

### Required product behavior

Scout should clearly distinguish:

- A Meta lead
- A Scout contact
- A Scout opportunity
- A conversation or interaction

One lead may become one contact, but the data model should not assume that automatically.

### Likely permissions and prerequisites

- A Facebook Page connected to the lead form
- Lead access configured for the business and app
- `leads_retrieval`
- `pages_manage_ads` or related Page/business permissions depending on the workflow
- Webhooks for timely lead notifications

## 4. Create and manage app ads with Meta Ads Manager

### Purpose

Supports advertising campaigns designed to drive app installs, app events, or app engagement.

### Scout features enabled

- Mobile app campaign setup
- App install campaign configuration
- App event optimization workflows
- Creative and placement management
- Mobile campaign reporting

### Additional prerequisites

- A registered mobile app in Meta
- App identifiers and platform configuration
- App Events or an approved measurement setup
- Correct iOS and Android attribution configuration

This capability is not required for the first Scout release if Scout initially focuses on social publishing, engagement, and business campaigns.

## 5. Access the Threads API

### Purpose

Allows Scout to read and manage Threads content for eligible Threads accounts.

### Scout features enabled

- Threads account connection
- Profile and account metadata
- Text post publishing where approved
- Threads post retrieval
- Replies and conversation monitoring where permitted
- Threads performance reporting where exposed by the API

### Product decision

Threads should be modeled as a separate social channel, even if the user authenticates through an Instagram-related Meta flow. Its post types, limits, and permissions should not be assumed to match Instagram.

## 6. Manage messaging and content on Instagram

### Purpose

Supports Instagram business content management and customer communication.

Meta’s newer Instagram API with Instagram Login can work without requiring a Facebook Page for eligible Instagram professional accounts. The relevant capability areas include Instagram business basics, content publishing, comment management, and messaging.

### Scout features enabled

- Connect an Instagram professional account
- Read profile and media information
- Publish supported image, video, carousel, and Reel content
- Schedule content through Scout’s scheduler
- Read and respond to comments
- Monitor mentions and comment activity where available
- Manage Instagram direct messages where approved
- Track publishing status and errors

### Likely permissions

- `instagram_business_basic`
- `instagram_business_content_publishing`
- `instagram_business_manage_comments`
- `instagram_business_manage_messages`

### Account prerequisites

- Eligible Instagram professional account
- Correct Meta Business setup where required
- App Review for permissions outside development-role testing
- A valid public media URL for publishing workflows

## 7. Connect with customers through WhatsApp

### Purpose

Supports WhatsApp Business customer messaging through the WhatsApp Business Platform.

### Scout features enabled

- Connect a WhatsApp Business account
- Receive inbound customer messages
- Send replies
- Use approved message templates when required
- Assign conversations to team members
- Track message status
- Attach conversations to leads, contacts, or campaigns
- Receive webhook events for new messages and delivery status

### Important prerequisites

- Meta Business portfolio
- WhatsApp Business Account
- Business phone number
- Phone number verification
- Webhook endpoint
- Approved templates for template-initiated messages

### Product boundary

WhatsApp should be treated as a conversation channel, not as a general-purpose social publishing channel.

## 8. Engage with customers on Messenger from Meta

### Purpose

Supports customer conversations connected to Facebook Pages through Messenger.

### Scout features enabled

- Facebook Page connection
- Inbound Messenger conversations
- Outbound replies
- Conversation assignment
- Message status and event tracking
- Automated routing to teams or AI agents
- Customer profile and conversation history

### Likely requirements

- Facebook Page
- Page access token
- Messenger product configuration
- Webhook subscription
- Page and messaging permissions

Messenger and Instagram Direct should share a common Scout conversation model while retaining channel-specific message metadata.

## 9. Create and manage ads with Ads MCP Server

### Purpose

Provides a tool-oriented interface for advertising workflows through an MCP-compatible server. This is useful for agent-assisted campaign operations and internal automation.

### Scout features enabled

- Natural-language campaign setup
- Agent-assisted campaign diagnostics
- Campaign and ad account queries
- Automated reporting workflows
- Draft creation through an agent before human approval
- Guided troubleshooting for failed ads or rejected creatives

### Safety requirements

Ads MCP actions should not publish or spend budget without an explicit approval step in Scout. Recommended states:

```text
Draft → Review required → Approved → Published → Monitoring
```

Every agent action should record:

- User who initiated it
- Tool or operation used
- Meta account affected
- Payload or changes proposed
- Approval status
- Timestamp
- Result or error

## Shared authentication and account architecture

Scout should support multiple connected Meta assets per Scout user.

```text
Scout user
└── social connection
    ├── Instagram account
    ├── Facebook Page
    ├── WhatsApp Business Account
    ├── Threads account
    └── Meta ad account
```

Recommended Supabase table:

```text
social_accounts
- id
- user_id
- provider              -- meta
- channel               -- instagram, facebook, threads, whatsapp, messenger, ads
- provider_account_id
- account_name
- account_username
- access_token_ciphertext
- refresh_token_ciphertext
- token_expires_at
- granted_scopes
- status
- metadata_json
- created_at
- updated_at
```

Tokens must be encrypted and never returned to the browser. Row Level Security must restrict each user to their own connected accounts.

## Recommended implementation order

### Phase 1: account connection

1. Configure Meta app settings.
2. Add OAuth redirect URLs.
3. Implement Meta OAuth callback routes.
4. Store connected account metadata and encrypted tokens in Supabase.
5. Add a connection health check.

### Phase 2: Instagram and Facebook Pages

1. Connect Instagram professional accounts.
2. Connect Facebook Pages.
3. Read profiles and existing media/posts.
4. Publish one test post.
5. Add comments and message webhooks.

### Phase 3: publishing and scheduling

1. Build a unified post draft model.
2. Add media validation.
3. Add per-channel publishing adapters.
4. Add scheduled jobs.
5. Track success, failure, retry, and partial publish states.

### Phase 4: reporting and ads

1. Sync ad accounts.
2. Sync campaign hierarchy.
3. Sync insights into Supabase.
4. Build campaign performance views.
5. Add lead capture and lead assignment.

### Phase 5: messaging and automation

1. Add Messenger conversations.
2. Add Instagram Direct.
3. Add WhatsApp Business.
4. Normalize message events.
5. Add AI-assisted routing with human approval.

## App Review and production checklist

Before going live, Scout will need:

- Public privacy policy
- Terms of service
- Accurate app descriptions
- Working OAuth redirect URLs
- Screencasts or test instructions for requested permissions
- A reviewer test account or test business asset
- Business verification where Meta requires it
- Webhook verification and production HTTPS
- Clear user-facing disconnect and data deletion flows
- Token revocation and expired-token handling
- Audit logs for publishing and advertising actions

## Immediate next step

The first technical slice should be **Connect Instagram / Facebook Page**. It gives Scout the foundation for publishing, comments, messaging, and account-aware UI without committing us to the more complex ads and WhatsApp flows too early.
