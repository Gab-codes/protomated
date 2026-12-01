Product / Software Engineer @ Protomated: Assessment
Time expectation: 3-4 hours of work + a 5-minute video walkthrough

Language: your choice of TypeScript or Python

Submission: a code repository, a short README, an AI log and a short video

Deadline: 7 days from receipt

Overview
Protomated builds operations systems for solo and small law firms: intake, booking, billing and the automations that connect them. In that kind of software a small mistake is a real cost: a wrong rounding rule sends a client the wrong invoice, and nobody notices until it is disputed.

This assessment is a small version of that work. You will:

Build a small module from a written spec, using object-oriented design.

Review a piece of AI-written code and find what is wrong with it.

Show us how you used AI along the way.

We are looking for three things:

Object-oriented design: Do you model the problem with sensible classes, and can you explain why?

Attention to detail: Do you notice the gap in the spec, the rounding rule, the invalid input?

How you use AI: Do you use it as a fast first draft you check, or as an answer you trust?

You do not need any framework, database or UI. Plain TypeScript or plain Python is enough.

AI Policy
You are expected to use AI tools (Claude, ChatGPT, Copilot, Cursor, etc.). That is how people work today and our team uses AI daily.

We don't mind that you used AI. We care how you used it, so you must keep an AI log (see "What to submit"). We look for whether you:

Understand every line you submit: you can explain it in the video and on the follow-up call

Checked the AI's work: AI invents requirements, skips edge cases and writes tests that pass for the wrong reasons

Ran everything yourself: your tests run and pass on your machine

Decided for yourself: where the spec is unclear, you made a decision and wrote it down, rather than accepting the AI's guess

Red flags:

Code you cannot explain, or that doesn't match your README

Tests that only check the happy path, or that were clearly never run

An AI log that shows no corrections: the AI was right every time, or you didn't check

Silently guessing at an unclear rule instead of flagging it

Generic code that ignores the spec's specific rules

What You'll Do
Part 1. Build the module (about 2 hours)
Below is the spec for the time-and-billing module of a fictional solo law firm. Like most real specs, it is a draft and it is not perfect.

Time and Billing, spec v0.2 (Harbor & Finch Law, fictional)

An attorney or staff member records a time entry against a matter: who did the work (a name and a role), the matter, the date, the minutes worked, and a description.

The description is required and may be at most 200 characters. Minutes must be a whole number greater than 0.

Time is billed in tenths of an hour (6-minute increments), rounded up. Any entry longer than 0 minutes bills at least 0.1 hour.

Hourly rates by role: Partner $400, Associate $250, Paralegal $120. A matter can override the rate for a role.

A matter is either hourly or flat fee. Flat-fee matters record time entries but bill the flat fee, not the hours.

An invoice covers one matter. It lists its entries, a subtotal, an optional percentage discount (0 to 100) applied to the subtotal, and a total. Amounts are in US dollars and rounded to the nearest cent, with halves rounded up.

Invoice numbers look like INV-2026-0001: the year, then a number that counts up within that year.

Once an invoice is finalized, its entries cannot be changed. A finalized invoice can be voided, which frees its entries to be billed again.

A time entry can only be on one active invoice at a time.

Build:

A small set of classes (for example TimeEntry, Matter, Invoice, and whatever else your design needs) that implement the spec.

Validation that rejects bad input with clear errors.

Automated tests (pytest or unittest for Python, Vitest or Jest for TypeScript) covering the happy path, invalid input, rounding and the edge cases you find. Aim for tests that would catch a real mistake, not tests that only raise coverage.

A README (see below) with your design and decisions.

The spec has gaps and contradictions. Find them. A few things to think about: when exactly rounding happens, what a flat-fee matter's discount applies to, what happens to numbers when an invoice is voided, and what the "year" in an invoice number means near New Year. For each gap you find, write down the decision you made and why. We care more about a clear decision than about which way you decided.

Keep your solution small and readable. A focused 150 to 400 lines plus tests is plenty. We would rather read a clean small solution than a large one.

Part 2. Review AI-written code (about 45 minutes)
An AI assistant was asked to implement the time entry and invoice classes from the spec above. This is what it wrote (Python; if you work in TypeScript, read it as pseudocode):

RATES = {"partner": 400, "associate": 250, "paralegal": 120}


class TimeEntry:
    def __init__(self, matter, role, minutes, description):
        self.matter = matter
        self.role = role
        self.minutes = minutes
        self.description = description

    def billable_hours(self):
        return round(self.minutes / 60, 1)

    def amount(self):
        return self.billable_hours() * RATES[self.role]


class Invoice:
    entries = []

    def __init__(self, discount=0):
        self.discount = discount

    def add(self, entry):
        self.entries.append(entry)

    def total(self):
        subtotal = sum(e.amount() for e in self.entries)
        return round(subtotal - self.discount / 100 * subtotal, 2)
Your task:

List every problem you can find, at least 6. For each one, say what is wrong, why it matters to the firm, and what you would do about it. Order them by how much damage they would do.

Show at least one problem with a tiny runnable example (an input and the wrong output you actually got when you ran it).

Say what you think went wrong when the AI wrote it, and what you would have asked it differently.

Part 3. AI log
Keep a record as you work (see "What to submit").

What To Submit
Repository (GitHub or GitLab link, or a zip) with your code and tests. Make sure we can open it. Include how to run the tests.

README in the repository (a page or less) covering:

Your design: the classes and why you split them that way

Each gap or contradiction you found in the spec and the decision you made

One thing you would do next with more time

Part 2 document: your list of problems and the runnable example(s)

AI log:

The prompts you gave AI, and anywhere you used it

The AI's raw output for at least one key step (paste it or share the chat link)

A short table: what you kept, changed, dropped and added, and why

At least two things the AI got wrong, missed or invented. If you honestly found none, explain how you checked

Short video walkthrough (3-5 minutes, Loom or YouTube unlisted):

Run your tests and show them passing

Walk through one design decision, and one decision you made about a gap in the spec

Show one place where the AI was wrong and how you caught it

Short notes (a few lines):

One thing that was harder than expected

One thing you weren't sure about

How to submit
Email the hiring manager at [hiring manager email]

Subject: "Engineer Assessment - [Your Name]"

Include links to your repository, documents, AI log and video (set sharing so we can open them)

Evaluation Criteria
Object-Oriented Design
Are the classes sensible, with clear responsibilities and no god object?

Is state protected where it should be (for example, can a finalized invoice be changed)?

Could someone add a new role or rate rule without rewriting everything?

Attention to Detail
Did you handle the rounding rule exactly (up to tenths, then half-up to the cent)?

Is money handled safely (no floating-point errors)?

Did you find the gaps and contradictions in the spec, not just the obvious ones?

How many of the problems in the Part 2 code did you find?

How You Use AI
Did you give the AI a clear task, and iterate when it fell short?

Does your log show real corrections, with reasons?

Can you tell what the AI is good at here and where it isn't?

Are your tests your own thinking, rather than whatever the AI suggested?

Code and Test Quality
Is the code readable, with good names and small functions?

Do the tests cover invalid input and edge cases, and would they fail if the code were wrong?

Does it run as described in your README?

Judgment and Communication
Are your decisions about the spec reasonable and written down clearly?

Is your writing clear and concise, and is your video coherent and honest?

Do you know what you didn't do?

Time Expectations
Part 1, build, tests and README: 2 hours

Part 2, code review: 45 minutes

AI log: 15 minutes

Video + notes: 30 minutes

Total: 3-4 hours

Don't spend more than 5 hours. If you run out of time, tell us what you would have done next. A smaller, correct solution beats a larger, unfinished one.

Rules of Engagement
The firm and spec are fictional. Don't try to find or contact the firm.

Don't use real client or personal data in your tests.

Don't include secrets or keys in your repository.

Work on your own. You may use AI and documentation, but the work and the understanding must be yours.

Next Steps After Submission
Stage 1: Review (48 hours)
We'll read your code, run your tests and watch your video.

Stage 2: Conversation (45 minutes)
If selected, we'll schedule a video call to:

Walk through your design and explain a few lines of your code

Go through one place the AI was wrong and how you caught it

Make a small change to your code together while you share your screen

Talk about how you'd approach a new feature

Stage 3: Team Fit (15-20 minutes)
Working hours and communication preferences

Questions about Protomated and the role

Questions? Email the hiring manager at dele@protomated.com with subject "Assessment Question - [Your Name]". We respond within 48 hours.

We're building tools that give independent professionals their time back. Careful engineering is how we keep that promise. Show us how you'd protect it.