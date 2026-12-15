# **Operator Interfaces**

## **`synth`**

Synth is an agent harness and runtime that provides services that radically accelerate and improve the interactions between human and agent, working together with synthdeck. 

Synth operates using workflow plans including built-in and honed workflows:

* *co-design* with design interviews and formal design reviews,   
* *wave-implementation* of sets of pre-designed features  
* *design-bash* with interactive design refinement of user-interfaces, APIs, commands lines and any other user-facing product surfaces based on usable prototypes,   
* *bug-fix* with automated testing and parallel bug fixing agent  
* *automated-research* optimizing a clear benchmark or metric using evolutionary techniques paired with talents for literature review, profiling, loss-pattern analysis, etc.

It also supports customizing workflow patterns under the guidance of agent or operator, drawing from custom or built-in talents (e.g. security-reviewer, literature-research).

The system supports usage of Claude Code and Antigravity coding agents for underlying coding. It can be run interactively through the CLI, or headless under the control of Synthdeck. It uses sandboxes crafted and optimized for high-efficiency research and development with safety with Synthecene services like gridfs, datagrid and grid-runner providing the tools agents need to be efficient and safe.

Synth automatically tracks agent plans and runs, session trajectories, ledgers for operator decisions, and data lineage. It can create and use environment snapshows, which can be used for pass@k sessions where operators can try multiple attempts using replayable sessions. Most importantly, snapshots, pass@k and operator feedback are combined to enable recursive self-improvement with synth improving workflows over time.

## **`synthdeck`**

Synthdeck is the web-console that is the primary interface for human operators driving swarms of synth sessions. The primary function of synthdeck is to provide structured interaction with agents, including: design interview questions, alternative comparison reviews, design artifact review, decision and design approvals, reverse centaur tasks where the agent instructs the operator what to do, operator curation, etc. Synthedeck also provides project management features including monitoring of all agent sessions, roadmap planning, bug reporting and management, and agent session plans and lifecycle management. Synthdeck also allows the operator to engage in interactive chats with individual agents, or review actual code. It is the central interface to the data behind agent sessions, providing access to trajectories & ledgers, snapshots, inter-agent messaging and the data written by agents to gridfs and datagrid.

# **Services**

## **`datagrid`**

Datagrid is a global distributed database with flexible schemas that can be used to safely move data between agents, experiments and operators. Datagrid tables are used for agents to collect data from running experiments, for reporting results to the operator, for providing data for training and validation. Internally, datagrid is used for tracking metadata about files in gridfs, trajectories, ledgers, agent-to-agent communication, run plan tracking and reporting and so on. The flexible schema of datagrid makes it easy to layer additional levels of understanding and enrichment to manage safety, privacy, compliance and quality.

## **`gridfs`**

Gridfs is a distributed filesystem available to agent sessions and experiments providing an efficient and safe way to move data between experiments and operators. The system supports cloud storage with multi-level tiering and caching, as well as advanced metadata (e.g. safety & privacy filtering), and on-demand / precompute processing using [scanner](#scanner).

## **`grid-runner`**

Grid-runner is an agent-safe experiment manager that allows agents to run experiments on reserved and/or cloud resources. For instance, this can be used to build and run isolated tests, performance benchmarking on fixed hardware without contention, ML training and evals on clusters of GPUs and TPUS, or even real-world experiments using reservations on physical laboratories. The system supports hierarchical bounded quotas (reserved and max), preemption, agent quota requests and delegation and operator controls. The system also provides metered and quota-managed usage of 3rd party commercial APIs including models (e.g. Claude, Gemini) and other services (e.g. Google Earth Engine) with built-in safety and lineage controls.

## **`scanner`** {#scanner}

Scanner provides data enrichments for quality, safety, privacy and other factors, on-demand and pre-processed. Signals include safety features (e.g. prompt injection detection), privacy (POO data), and quality (e.g. session intent detection). Signals can use custom code, models, 3rd party APIs, and LLM rubrics. The system supports curated calibration, evaluation benchmarks and automated improvement (e.g. prompt optimization and model fine-tuning) where possible.

## **`identity`**

The identity service manages organizations using synth, operator authentication, synth clients, and agent sessions and runs. Identity is validated in every service using zero-trust policies, and is used by the access control policy engine to control what rights agents have with regards to experiments, gridfs files, datagrid tables, etc.  
