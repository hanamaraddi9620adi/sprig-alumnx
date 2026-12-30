# Sprig

[Open the live app](https://sprig-alumnx.vercel.app) · [Architecture flowchart](docs/architecture.png) · [Alumnx program guide](https://docs.google.com/document/d/12lz4L7rbOod86ouZ_ir5pd_uwySbnuw6uUKwNaZcd84/edit?usp=sharing)

Sprig helps a learner choose an Alumnx program and find openings that fit their skills. It answers from a curated copy of the program guide, cites the relevant section and searches Alumnx Jobs through a read-only MCP client. You can try the deployed version without signing in.

## Try it in two minutes

1. Ask “What is the difference between the two Accelerator plans?” Open the section link to verify the fees.
2. Start another chat with “What is Personalized AI Mentorship?” Follow up with “How much does it cost?” Then ask about a scholarship. Sprig should explain that it cannot verify a scholarship.
3. Choose **Find matching jobs** and try the fictional résumé. Remove a skill, run the search and inspect the matching and missing skills. Try “Bengaluru only” to narrow that shortlist. Open a listing to verify its requirements before applying.
4. Ask “Find Python jobs” for a keyword search. Tap the usage under a reply and compare it to the thread total in the header.
5. Rate a reply, reload the page, reopen the thread and select **Analytics**. Compare all chats with a single thread. The numbers come from the current browser.

## Run locally

Use Node.js 24 and npm on a machine with access to npm and Hugging Face.

```sh
git clone https://github.com/hanamaraddi9620adi/sprig-alumnx.git
cd sprig-alumnx
npm ci --ignore-scripts
npm run setup
npm test
npm run dev
```

Open the URL printed by Vite. The development server includes the chat endpoint. Setup downloads the quantized [MiniLM model and vocabulary](https://huggingface.co/Xenova/all-MiniLM-L6-v2), checks SHA-256 digests and indexes the guide and sentiment examples. The CPU runtime ships in the npm package. Production builds run setup automatically.

For live jobs, sign in to [Alumnx Jobs](https://alumnx.com/jobs), select **Connect through MCP** and put your own private URL in an ignored file named `.env.local` as the value of `ALUMNX_MCP_URL`. Restart the server. Never prefix the variable with VITE_ or paste it into chat. Without it, guide questions, analytics and offline tests still work. Job searches show a retry message.

## Architecture

![Flow from chat through retrieval or job search to usage and feedback](docs/architecture.png)

| Component | Decision and trade-off |
| --- | --- |
| [React client](src/main.jsx) | Browser storage keeps named threads, structured profiles, replies and ratings across reloads. Clearing the site data removes them. Use a private device. |
| [Document reader](src/files.js) | PDF.js reads up to ten text pages. DOCX extraction reads the main XML document. Files are limited to 5 MB. Images, scanned PDFs and legacy DOC files need conversion. Only use your own or fictional data. |
| [Node endpoint](api/chat.js) | Validates profiles, checks origin and request size, and limits requests per instance. The raw attachment stays on the device. Typed chat, selected context and the reviewed profile go to the server. |
| [Retrieval](src/agent.js) | ONNX Runtime embeds the question. Rules handle explicit topics and short follow-ups. Cosine similarity and keyword evidence rank 42 passages. Returning stored answers keeps fees and dates reproducible. Ambiguous questions can still select the wrong topic. Refresh [the passages](src/knowledge.js) and rebuild when the guide changes. |
| [MCP client](src/mcp.js) | Only search_jobs_by_keyword and search_jobs_by_resume are allowed. Alumnx receives a search term or a summary of degree, experience and recognized skills. The connector is server-only. |
| [Ranking](src/jobs.js) | Deduplicate portal links and rerank up to 16 candidates. Skill coverage contributes up to 55 points. Meeting the experience minimum adds 18 and falling short subtracts 42. A location match adds 30. Source order adds 12 divided by rank. Show up to eight cards. City follow-ups filter the previous cards. Results depend on portal availability and the skill dictionary. |

### Measurement and evaluation

MiniLM input includes special tokens. Tool arguments, returned text and reply prose use the same WordPiece vocabulary for volume comparisons. Embeddings produce vectors. There is no paid generation call. The displayed $0 model charge excludes server compute, hosting and network costs. Open analytics to inspect the per-stage sums and question categories.

Human satisfaction is the share of explicit ratings marked Happy. For unrated turns, the classifier uses sentiment examples, wording and previous context. A later user reaction can supply evidence about an earlier answer. Estimates stay separate from human ratings and are uncertain when the learner gives no signal.

Run `npm test` for retrieval, context, feedback, ranking and simulated tool cases. For manual checks, use a synthetic PDF and DOCX containing the same skills, compare the preview, test both live searches and reload a rated thread. Live results change as jobs open and close.

## Deploy

Run `npm run build` and deploy the repository root as a Vite project on Vercel with Node.js 24. Set ALUMNX_MCP_URL as a sensitive production variable before deployment. The output directory is `dist`. The [function configuration](vercel.json) bundles the generated model with the Node function. A static host alone cannot serve the API. After deploying, run both searches and a cited question on the public URL. To regenerate the diagram, run `node docs/diagram.js`.

Built with AI coding assistance for the Alumnx AI Labs FDE Talent Hunt. This independent project does not represent Alumnx.
