## Week 4: Chat with Your Data — The Power of Retrieval-Augmented Generation (RAG)

> **Big idea:** A normal LLM only knows what it was trained on and what you put in the current prompt. RAG searches *your own documents first*, then gives the most relevant information to the AI before it answers.

---

### Table of Contents

1. [The Problem: The Isolated Professor](#1-the-problem-the-isolated-professor)
2. [The Solution: What Is RAG?](#2-the-solution-what-is-rag)
3. [Core Concepts](#3-core-concepts)
4. [The RAG Pipeline](#4-the-rag-pipeline)
5. [End-to-End Example](#5-end-to-end-example)
6. [Key Takeaways](#6-key-takeaways)

---

### 1. The Problem: The Isolated Professor

Imagine a brilliant Computer Science professor who knows JavaScript, React, Node.js, APIs, and databases, locked in a room with no internet, no class schedule, no pricing sheet, and no internal notes. They can answer general programming questions, but they can't reliably answer questions about information they were never given. An LLM is in the same position.

#### Three limitations of a standalone LLM

| Limitation | What it means | Example |
|---|---|---|
| **Knowledge cutoff** | The model is frozen at its training date and doesn't know newer events, schedules, prices, or policies. | "When does the next Evangadi batch start?" |
| **Private data** | Company documents (prices, internal schedules, policies) were never in the training data. | "How much is the Full Stack class?" |
| **Hallucination** | The model produces confident, believable text that isn't supported by facts. | "Around $5,000", "It starts next Monday", "Yes, always" |

Hallucination is especially risky in company chatbots, because a wrong price, start date, or policy can confuse users and create support problems.

#### The old solution: fine-tuning

Fine-tuning means training an existing model further on your own examples, like sending the professor to orientation to memorize documents.

- **Fine-tuning** is better for changing behavior, tone, style, or output format.
- **RAG** is better for changing facts, private documents, schedules, prices, FAQs, and policies.

If your schedule changes monthly, retraining monthly is slow, costly, and unnecessary.

---

### 2. The Solution: What Is RAG?

**RAG = Retrieval-Augmented Generation.** The AI answers using external information retrieved at the moment the user asks a question.

| Part | Meaning | Simple explanation |
|---|---|---|
| **Retrieval** | Search for relevant information | Find the right page, paragraph, or chunk from your documents |
| **Augmented** | Add that information to the prompt | Give the AI the evidence before asking it to answer |
| **Generation** | Let the LLM write the final response | The AI reads the context and produces a clear answer |

Instead of changing the professor's brain, we hand them the correct page of the handbook at the moment the question is asked:

1. The student asks: *"When does the Phase 3 React class start?"*
2. The system searches the course calendar.
3. It retrieves the paragraph containing the Phase 3 start date.
4. It sends the question **and** that paragraph to the LLM.
5. The LLM answers based on that paragraph.

> RAG does not make the model permanently memorize your data. It gives the model the right data *temporarily*, inside the current request.

#### Why it works

- The **search system** finds the evidence.
- The **LLM** turns the evidence into a useful, natural answer.
- The **prompt rules** stop unsupported guessing.

---

### 3. Core Concepts

#### A. The Context Window

The context window is the maximum amount of text an LLM can read in one request. It includes the system prompt, user question, retrieved context, previous chat messages, and instructions.

Even with a large window, sending too much is a bad habit: it raises cost, slows responses, and makes it harder for the model to focus.

- ❌ Send a 10,000-page textbook with every question.
- ✅ Search the textbook and send only the few most relevant paragraphs.

#### B. Context Stuffing

Placing the retrieved text directly into the prompt. This is the **"Augmented"** part of RAG.

```text
System Prompt:
You are a helpful Evangadi assistant.
Use only the context below to answer the student.

Context:
[PASTE RETRIEVED TEXT HERE]

Student Question:
[PASTE USER QUESTION HERE]
```

The model isn't asked to *remember* the answer, only to *read* the provided context and answer from it.

#### C. Hallucination Prevention

Strict prompt rules that stop the AI from guessing when the answer isn't in the retrieved context:

```text
If the answer is not found in the provided context, say:
"I do not know based on the provided information."
Do not use outside knowledge.
Do not guess.
Do not invent details.
```

---

### 4. The RAG Pipeline

```text
Ingestion -> Chunking -> Embedding -> Storage -> Retrieval -> Generation
```

Think of it as a library system for the AI: first organize the documents, then search the library when a question arrives.

#### Step 1: Ingestion — Loading the Data

Bring information into the system from text files, PDFs, Word docs, web pages, manuals, FAQs, or database records (e.g. `evangadi-info.txt`).

**Good practice:** save metadata (file name, section title, date, source type). It helps you show where an answer came from and filter by document type.

#### Step 2: Chunking — Splitting the Text

Break large documents into smaller pieces that are easier to embed, store, search, and send to the LLM.

| Bad chunking | Good chunking |
|---|---|
| Cuts a sentence in half | Keeps complete ideas together |
| Chunks with no context | Uses overlap so meaning continues between chunks |
| Chunks too large to search accurately | Medium-sized pieces: specific but meaningful |
| Ignores paragraphs and headings | Uses paragraphs, sentences, and headings as natural boundaries |

**Recursive chunking** tries larger natural boundaries first, then smaller ones only when necessary:

1. Split by large sections or headings
2. If still too large, split by paragraph
3. Then by sentence
4. Finally by characters

**Overlap** repeats a small part of the previous chunk in the next one (e.g. the last 50 characters of Chunk 1 appear at the start of Chunk 2). Without it, meaning can be lost, for example if one chunk ends with *"The Full Stack class price is"* and the next begins with *"$1000"*.

#### Step 3: Embedding — Translating Text into Meaning Vectors

An embedding is a list of numbers representing the *meaning* of a text chunk.

```text
Text chunk:  "The Full Stack class price is $1000."
Embedding:   [0.13, -0.44, 0.82, 0.06, ...]
```

> The **same embedding model** must be used for both the stored chunks and the user's question, so their meanings can be compared.

#### Step 4: Storage — Saving the Vectors

Save the chunk text and its vector so it can be searched later.

| Column | Purpose |
|---|---|
| `id` | Unique identifier for the chunk |
| `content` | The actual text of the chunk |
| `embedding` | Vector representation (stored as JSON in the learning version) |
| `source` | The file or document the chunk came from |
| `metadata` | Optional details: section, page, topic, date |

For learning, we use **MySQL with a JSON column**. In production, a dedicated **vector database** is usually better for large-scale similarity search.

#### Step 5: Retrieval — Searching by Meaning

Convert the user's question into a vector, compare it with every stored chunk vector, and rank the chunks by **cosine similarity** (a high score means close in meaning).

| Chunk | Score | Decision |
|---|---|---|
| Full Stack class price is $1000 | 0.92 | ✅ Use. Very relevant |
| React phase starts on Saturday | 0.63 | ⚠️ Maybe useful, but not about price |
| Office holiday schedule | 0.18 | ❌ Ignore |

- **Top-k:** select only the top few chunks (e.g. top 3).
- **Threshold:** ignore chunks below a minimum score (e.g. 0.70) so weak or irrelevant context doesn't confuse the LLM.

#### Step 6: Generation — Producing the Final Answer

Insert the retrieved chunks into a prompt, add the user's question, and ask the LLM to answer using only that context.

```text
You are a helpful Evangadi Professor.
Use ONLY the context below.
If the answer is not in the context, say "I do not know based on the provided information."

Context:
[Top 3 retrieved chunks]

Question:
[Student question]

Answer:
```

The search system finds evidence; the LLM explains it.

---

### 5. End-to-End Example

**Student:** *How much is the Full Stack class?*

**Behind the scenes:**

1. The app receives the question.
2. The question is converted into an embedding vector.
3. That vector is compared with all stored chunk vectors.
4. The top matching chunks are selected.
5. The chunks are inserted into the prompt as context.
6. The LLM answers using only that context.

**Retrieved context:**

```text
Chunk 1: The Full Stack Development class costs $1000. Students may contact support for payment options.
Chunk 2: The next Full Stack batch begins on Saturday. Orientation details will be sent by email.
Chunk 3: Students should complete registration before the start of the batch.
```

**Final answer:**

> The Full Stack Development class costs $1000. For payment options, students should contact support.

The answer is grounded in the retrieved context, not a guess.

**When the answer isn't found**

**Student:** *Who is the CEO of Apple?*
Only Evangadi course information is retrieved, so the correct response is:

> I do not know based on the provided information.

This strictness is exactly what we want in a controlled company chatbot: it stays inside the knowledge base it was designed for.

---

### 6. Key Takeaways

- RAG is like giving an AI an **open-book exam**: search the documents first, put the relevant paragraphs in the prompt, and tell the AI to answer only from them.
- It makes answers **more accurate, easier to update, and safer** than guessing.
- Use **fine-tuning** for behavior and style, and **RAG** for changing facts and private data.
- The pipeline: **Ingestion → Chunking → Embedding → Storage → Retrieval → Generation**.
- Good chunking, overlap, top-k, and a similarity threshold all improve retrieval quality.
- Strict prompt rules are the guardrail against hallucination.
- RAG doesn't make the model magically know everything. It gives the model **the right information at the right time**.

---

### Tech Used in This Week's Lab

- Text source: `evangadi-info.txt`
- Storage: MySQL (JSON column for embeddings)
- Similarity: cosine similarity with top-k and threshold filtering
- LLM: prompt with context stuffing and hallucination-prevention rules

*(Edit this section to match the exact libraries, models, and code you used.)*
