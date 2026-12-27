-- =============================================================================
-- SwitchReady Seed 0002: Curated Questions, Protected Answer Keys, 82 DSA
-- Problems, and Sample Knowledge Tests.
-- Idempotent seed script using unique slugs.
-- =============================================================================

-- Helper: insert a question + options + protected answer key cleanly
create or replace function pg_temp.seed_mcq(
  p_slug text, p_tech_slug text, p_topic_slug text, p_title text, p_desc text,
  p_diff text, p_cat text, p_code text, p_lang text,
  p_opts text[], p_correct_idx int, p_expected text, p_explanation text,
  p_mistakes text[], p_followups text[]
) returns void language plpgsql as $$
declare
  v_tech_id uuid;
  v_topic_id uuid;
  v_qid uuid;
  v_labels text[] := array['A','B','C','D'];
  v_opt_id uuid;
  v_correct_id uuid;
  i int;
begin
  select id into v_tech_id from public.technologies where slug = p_tech_slug;
  select id into v_topic_id from public.topics where slug = p_topic_slug;

  insert into public.questions (
    slug, technology_id, topic_id, title, description, difficulty,
    question_type, interview_category, code_example, code_language, follow_up_questions
  ) values (
    p_slug, v_tech_id, v_topic_id, p_title, p_desc, p_diff,
    'mcq', p_cat, p_code, p_lang, p_followups
  )
  on conflict (slug) do update set
    title = excluded.title,
    description = excluded.description,
    difficulty = excluded.difficulty
  returning id into v_qid;

  for i in 1..array_length(p_opts, 1) loop
    insert into public.question_options (question_id, option_label, option_text, sort_order)
    values (v_qid, v_labels[i], p_opts[i], i)
    on conflict (question_id, option_label) do update set option_text = excluded.option_text
    returning id into v_opt_id;

    if i = p_correct_idx then
      v_correct_id := v_opt_id;
    end if;
  end loop;

  insert into public.question_answer_keys (question_id, correct_option_ids, expected_answer, detailed_explanation, common_mistakes)
  values (v_qid, array[v_correct_id], p_expected, p_explanation, p_mistakes)
  on conflict (question_id) do update set
    correct_option_ids = excluded.correct_option_ids,
    expected_answer = excluded.expected_answer,
    detailed_explanation = excluded.detailed_explanation,
    common_mistakes = excluded.common_mistakes;
end;
$$;

create or replace function pg_temp.seed_open_q(
  p_slug text, p_tech_slug text, p_topic_slug text, p_title text, p_desc text,
  p_diff text, p_qtype text, p_cat text, p_code text, p_lang text,
  p_expected text, p_explanation text, p_mistakes text[], p_followups text[]
) returns void language plpgsql as $$
declare
  v_tech_id uuid;
  v_topic_id uuid;
  v_qid uuid;
begin
  select id into v_tech_id from public.technologies where slug = p_tech_slug;
  select id into v_topic_id from public.topics where slug = p_topic_slug;

  insert into public.questions (
    slug, technology_id, topic_id, title, description, difficulty,
    question_type, interview_category, code_example, code_language, follow_up_questions
  ) values (
    p_slug, v_tech_id, v_topic_id, p_title, p_desc, p_diff,
    p_qtype, p_cat, p_code, p_lang, p_followups
  )
  on conflict (slug) do update set
    title = excluded.title,
    description = excluded.description
  returning id into v_qid;

  insert into public.question_answer_keys (question_id, correct_option_ids, expected_answer, detailed_explanation, common_mistakes)
  values (v_qid, '{}'::uuid[], p_expected, p_explanation, p_mistakes)
  on conflict (question_id) do update set
    expected_answer = excluded.expected_answer,
    detailed_explanation = excluded.detailed_explanation,
    common_mistakes = excluded.common_mistakes;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. CURATED MCQ QUESTIONS (Server-scored in Knowledge Tests!)
-- -----------------------------------------------------------------------------
select pg_temp.seed_mcq(
  'java-hashmap-treeify', 'java', 'java-collections-internals',
  'When does Java 8+ HashMap convert a bucket linked list to a red-black tree?',
  'Choose the condition under which a HashMap bucket converts from a linked list to a balanced tree.',
  'medium', 'core', null, null,
  array[
    'When bucket size reaches 4 regardless of table capacity',
    'When bucket size reaches 8 AND table capacity is at least 64',
    'When total map size exceeds 16 entries',
    'When load factor reaches 0.75 on any bucket'
  ], 2,
  'Option B: Bucket size >= 8 (TREEIFY_THRESHOLD) AND table capacity >= 64 (MIN_TREEIFY_CAPACITY).',
  'If a bucket hits 8 nodes while capacity is below 64, HashMap resizes the table first rather than treeifying immediately. Treeification caps worst-case bucket lookup at O(log n).',
  array['Forgetting the MIN_TREEIFY_CAPACITY = 64 requirement'],
  array['What is UNTREEIFY_THRESHOLD during resize?', 'Why do keys need to implement Comparable for best performance?']
);

select pg_temp.seed_mcq(
  'java-volatile-atomicity', 'java', 'java-multithreading-concurrency',
  'What does the volatile keyword guarantee for a shared int counter in Java?',
  'Multiple threads execute counter++ on a volatile int field. Which statement is true?',
  'medium', 'technical', 'volatile int counter = 0;\nvoid inc() { counter++; }', 'java',
  array[
    'Both visibility and atomicity for counter++',
    'Visibility and ordering, but NOT atomicity for compound read-modify-write',
    'Mutual exclusion equivalent to synchronized',
    'Automatic lock striping across CPU cores'
  ], 2,
  'Option B: volatile provides visibility and happens-before ordering, NOT atomicity.',
  'counter++ compiles to three steps (read, increment, write). Two threads can read the same value and overwrite each other. Use AtomicInteger or synchronization for atomic increments.',
  array['Assuming volatile makes ++ thread-safe'],
  array['How does AtomicInteger use CAS under the hood?', 'When is volatile sufficient (e.g., stop flag)?']
);

select pg_temp.seed_mcq(
  'java-string-pool-eq', 'java', 'java-strings-object-exceptions',
  'What is printed when comparing string literal and new String() with == and equals()?',
  'Predict the console output of the snippet below.',
  'easy', 'core', 'String a = "switch";\nString b = new String("switch");\nSystem.out.println((a == b) + ":" + a.equals(b));', 'java',
  array[
    'true:true',
    'false:true',
    'true:false',
    'false:false'
  ], 2,
  'Option B: false:true.',
  'new String("switch") allocates a distinct object on the heap outside the literal pool reference, so == (reference comparison) is false while equals() (content comparison) is true.',
  array['Using == instead of equals() for String comparisons'],
  array['What does b.intern() == a evaluate to?']
);

select pg_temp.seed_mcq(
  'java-stream-lazy', 'java', 'java-8-streams',
  'When are intermediate operations like filter() and map() executed in a Java Stream?',
  'Consider a stream pipeline containing filter() and map() without any terminal operation.',
  'easy', 'core', 'Stream<String> s = list.stream().filter(x -> x.length() > 3).map(String::toUpperCase);', 'java',
  array[
    'Immediately when filter() is invoked',
    'In a background ForkJoinPool thread',
    'Only when a terminal operation like collect() or count() is invoked',
    'At compile time via bytecode optimization'
  ], 3,
  'Option C: Stream intermediate operations are lazy and only execute on a terminal operation.',
  'Streams build a pipeline description and fuse operations per element when triggered by a terminal call, enabling short-circuiting like findFirst().',
  array['Expecting side effects inside peek() to run without a terminal operation'],
  array['Can a Stream instance be reused after collect()?']
);

select pg_temp.seed_mcq(
  'java-virtual-threads-use', 'java', 'jvm-internals-modern-java',
  'For which workload do Java 21 virtual threads provide the biggest benefit?',
  'Choose the primary workload where virtual threads outperform traditional fixed platform thread pools.',
  'medium', 'technical', null, null,
  array[
    'Tight CPU-bound matrix multiplication loops',
    'High-concurrency blocking I/O workloads (HTTP, DB calls)',
    'Single-threaded batch parsing with zero I/O',
    'GPU-accelerated tensor computation'
  ], 2,
  'Option B: High-concurrency blocking I/O workloads.',
  'Virtual threads park cheaply on the heap when blocked on I/O, freeing the underlying carrier platform thread for other virtual threads.',
  array['Pooling virtual threads like platform threads', 'Holding synchronized blocks around blocking I/O causing pinning'],
  array['How does carrier-thread pinning happen in Java 21?']
);

select pg_temp.seed_mcq(
  'spring-transactional-self', 'spring-boot', 'jpa-transactions-locking',
  'Why does @Transactional often silently fail when called from another method in the same Spring bean?',
  'Service method A (non-transactional) calls this.methodB() annotated with @Transactional.',
  'medium', 'technical', 'public void methodA() { this.methodB(); }\n@Transactional public void methodB() { /* writes */ }', 'java',
  array[
    'Spring ignores @Transactional on public methods',
    'Internal self-invocation bypasses the Spring AOP proxy',
    'PostgreSQL disables transactions inside loops',
    'Bean scopes default to prototype'
  ], 2,
  'Option B: Self-invocation calls the raw target instance directly, bypassing the Spring AOP proxy.',
  'Transaction interceptors wrap the bean proxy. Calling this.methodB() skips the proxy unless refactored to another bean, TransactionTemplate, or called externally.',
  array['Debugging rollback rules while missing proxy bypass'],
  array['What happens with checked exceptions in @Transactional by default?']
);

select pg_temp.seed_mcq(
  'spring-constructor-di', 'spring-boot', 'spring-ioc-bean-lifecycle',
  'Why is constructor injection generally preferred over field injection in Spring?',
  'Select the most accurate engineering reason.',
  'easy', 'technical', null, null,
  array[
    'Field injection cannot inject interfaces',
    'Constructor injection supports immutability, easier unit testing, and fails fast on circular dependencies',
    'Constructor injection uses less heap memory per JVM',
    'Field injection is incompatible with @RestController'
  ], 2,
  'Option B: Final immutable fields, easy pure-Java unit testing, and fail-fast dependency checks.',
  'With constructor injection, required collaborators are explicit and you can instantiate classes in unit tests with `new OrderService(mockRepo)` without Spring reflection.',
  array['Using @Autowired on private fields everywhere'],
  array['When might setter injection still make sense?']
);

select pg_temp.seed_mcq(
  'hibernate-nplus1-fix', 'hibernate-jpa', 'hibernate-relationships-nplus1',
  'You load 50 orders and access order.getItems() in a loop, triggering 51 SQL queries. What is this issue?',
  'Identify the classic ORM performance issue and its best fix.',
  'medium', 'production', null, null,
  array[
    'Phantom read — fix with SERIALIZABLE isolation',
    'N+1 select problem — fix with JOIN FETCH, @EntityGraph, or @BatchSize',
    'Dirty check overflow — fix by disabling transactions',
    'L2 cache deadlock — fix by removing primary keys'
  ], 2,
  'Option B: N+1 select problem — resolve with JOIN FETCH / @EntityGraph / batch fetching.',
  '1 query fetches the N parent orders, and N lazy queries fetch each order items collection. Batch fetching or JOIN FETCH collapses this to 1–2 queries.',
  array['Switching all relations to FetchType.EAGER blindly'],
  array['Why should you be careful combining collection JOIN FETCH with Pageable?']
);

select pg_temp.seed_mcq(
  'sql-where-vs-having', 'sql', 'sql-queries-ctes-windows',
  'Which SQL clause filters groups AFTER GROUP BY aggregation?',
  'You want departments whose average salary exceeds 120000.',
  'easy', 'core', null, null,
  array['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'], 3,
  'Option C: HAVING filters aggregated groups.',
  'WHERE filters individual rows before grouping; HAVING filters grouped rows after aggregate functions (AVG, COUNT, SUM) are computed.',
  array['Putting AVG(salary) > 120000 inside WHERE'],
  array['What is the logical execution order of SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY?']
);

select pg_temp.seed_mcq(
  'sql-composite-index-order', 'sql', 'sql-indexing-acid-optimization',
  'Given composite index (user_id, created_at), which WHERE clause uses the index most effectively?',
  'Assume standard PostgreSQL B-tree index on (user_id, created_at).',
  'medium', 'production', null, null,
  array[
    'WHERE created_at >= ''2026-01-01''',
    'WHERE user_id = 42 AND created_at >= ''2026-01-01''',
    'WHERE LOWER(CAST(user_id AS TEXT)) = ''42''',
    'WHERE created_at IS NOT NULL OR notes LIKE ''%vip%'''
  ], 2,
  'Option B: Leading column equality (user_id = 42) + range on second column (created_at >= ...).',
  'B-tree composite indexes satisfy the leftmost prefix rule cleanly when the leading column has an equality predicate and the trailing column has a range/sort predicate.',
  array['Assuming an index on (a, b) always speeds up queries filtering only on b'],
  array['When might an Index-Only Scan occur in PostgreSQL?']
);

select pg_temp.seed_mcq(
  'sql-window-dense-rank', 'sql', 'sql-queries-ctes-windows',
  'For salaries [100, 100, 80], what ranks does DENSE_RANK() OVER (ORDER BY salary DESC) return?',
  'Contrast DENSE_RANK() against RANK() and ROW_NUMBER().',
  'easy', 'core', null, null,
  array['1, 2, 3', '1, 1, 3', '1, 1, 2', '1, 2, 2'], 3,
  'Option C: 1, 1, 2.',
  'DENSE_RANK() assigns identical ranks to ties without leaving gaps. RANK() produces 1, 1, 3 and ROW_NUMBER() produces 1, 2, 3.',
  array['Confusing RANK() with DENSE_RANK() in 2nd-highest salary questions'],
  array['How do you handle a tie for the 2nd highest salary?']
);

select pg_temp.seed_mcq(
  'kafka-consumer-parallelism', 'kafka', 'kafka-streaming-fundamentals',
  'A Kafka topic has 4 partitions and a consumer group starts 6 consumer instances. How many stay idle?',
  'Assume standard Kafka single-group assignment.',
  'easy', 'technical', null, null,
  array['0 idle — partitions split dynamically', '2 consumers stay idle', '4 consumers stay idle', 'All 6 stop rebalancing'], 2,
  'Option B: 2 consumers remain idle.',
  'Within a single consumer group, each partition is assigned to at most one consumer instance. Maximum parallel consumers in a group equals the partition count.',
  array['Scaling pods beyond partition count expecting higher throughput'],
  array['What trade-offs come with creating too many partitions?']
);

select pg_temp.seed_mcq(
  'redis-cache-aside-update', 'kafka', 'redis-caching-strategies',
  'In cache-aside, what is the safest typical write order when updating an entity?',
  'Choose the standard sequence to minimize long-lived stale reads.',
  'medium', 'architecture', null, null,
  array[
    'Delete cache only and skip DB write',
    'Update database first, then invalidate (delete) the cache key',
    'Sleep 5 seconds before writing to cache',
    'Flush the entire Redis instance on every update'
  ], 2,
  'Option B: Update DB first, then delete the cache key so the next read refills fresh data.',
  'Deleting rather than overwriting cache avoids race conditions where two concurrent writers interleave stale payloads in Redis. Combine with reasonable TTL as a safety net.',
  array['Updating cache before DB commits (if DB rolls back, cache stays wrong)'],
  array['What is the Outbox or CDC pattern for reliable cache invalidation?']
);

select pg_temp.seed_mcq(
  'ms-idempotency-retry', 'microservices', 'microservices-architecture-resilience',
  'Before adding automatic HTTP retries on a POST /payments endpoint, what MUST the service support?',
  'Prevent duplicate financial charges during network timeouts.',
  'medium', 'architecture', null, null,
  array[
    'Infinite retry loops without backoff',
    'Idempotency keys stored durably so retried requests return the original outcome',
    'Switching POST to GET',
    'Removing request timeouts'
  ], 2,
  'Option B: Idempotency keys with durable deduplication.',
  'A client timeout does not guarantee the server failed to commit. An idempotency key ensures repeated attempts execute the side effect at most once.',
  array['Retrying non-idempotent POST endpoints blindly'],
  array['How do you handle two identical requests arriving concurrently?']
);

select pg_temp.seed_mcq(
  'js-event-loop-order', 'javascript', 'js-closures-prototypes-async',
  'What is the console output order for synchronous logs, Promise.then, and setTimeout(0)?',
  'Predict the exact log order.',
  'easy', 'core', 'console.log("1");\nsetTimeout(() => console.log("2"), 0);\nPromise.resolve().then(() => console.log("3"));\nconsole.log("4");', 'javascript',
  array['1, 2, 3, 4', '1, 4, 2, 3', '1, 4, 3, 2', '1, 3, 4, 2'], 3,
  'Option C: 1, 4, 3, 2.',
  'Synchronous code runs first (1, 4). Then the microtask queue (Promise.then -> 3) drains completely before the next macrotask (setTimeout -> 2).',
  array['Assuming setTimeout(fn, 0) executes immediately or before Promises'],
  array['Can infinite microtasks starve rendering and setTimeout?']
);

select pg_temp.seed_mcq(
  'react-key-index', 'react', 'react-hooks-rendering-perf',
  'Why should you avoid array indices as React list keys when items can be reordered or deleted?',
  'Choose the core reconciliation issue.',
  'easy', 'technical', null, null,
  array[
    'Index keys throw syntax errors in strict mode',
    'React ties component/DOM state to positions instead of item identity, causing stale state bugs',
    'Index keys disable CSS Grid',
    'Index keys stop useEffect from ever running'
  ], 2,
  'Option B: Position-based keys break identity during insert/delete/reorder, misaligning local input/component state.',
  'Use stable unique entity IDs (e.g., item.id) so React reconciles the exact element instance across mutations.',
  array['Generating Math.random() as key on every render (causes full remount)'],
  array['When is an array index acceptable as a key?']
);

select pg_temp.seed_mcq(
  'react-rtk-vs-rq', 'react', 'react-hooks-rendering-perf',
  'How do Redux Toolkit and React Query (TanStack Query) complement each other in a large dashboard?',
  'Select the best architectural separation of concerns.',
  'medium', 'architecture', null, null,
  array[
    'React Query replaces TypeScript types',
    'React Query manages remote server cache/invalidation while RTK manages complex client/UI state',
    'Both must duplicate every API response inside slices manually',
    'RTK cannot handle async actions'
  ], 2,
  'Option B: Server state (caching, retries, refetch, deduping) belongs in React Query; client UI/workflow state belongs in RTK/Context.',
  'Separating server state removes huge boilerplate (loading/error flags, stale cache bugs) from Redux slices.',
  array['Storing every fetched list permanently inside global Redux state'],
  array['What does staleTime vs gcTime control in React Query?']
);

select pg_temp.seed_mcq(
  'aws-rds-security', 'aws', 'aws-core-services',
  'Where should an Amazon RDS PostgreSQL database be placed in a production 3-tier VPC?',
  'Choose the secure default network placement.',
  'easy', 'architecture', null, null,
  array[
    'In a public subnet with 0.0.0.0/0 port 5432 open',
    'In a private/isolated subnet allowing port 5432 only from the app security group',
    'Directly inside an S3 bucket',
    'Behind CloudFront edge distribution'
  ], 2,
  'Option B: Private subnet with least-privilege security group referencing the application SG.',
  'Only the public load balancer sits in public subnets. App containers and RDS live in private subnets to shrink blast radius.',
  array['Exposing RDS publicly for convenience during setup'],
  array['How do engineers access private RDS securely for troubleshooting?']
);

select pg_temp.seed_mcq(
  'k8s-readiness-vs-liveness', 'devops', 'git-maven-cicd-docker-k8s',
  'What happens when a Kubernetes readinessProbe fails (while livenessProbe passes)?',
  'Choose the exact kubelet/Service behavior.',
  'medium', 'production', null, null,
  array[
    'Kubernetes deletes the Deployment immediately',
    'The Pod is removed from Service endpoints (stops receiving traffic) without restarting',
    'The container is killed and restarted immediately',
    'Kubernetes scales replicas down to zero'
  ], 2,
  'Option B: Traffic stops flowing to the Pod until readiness recovers; no restart occurs.',
  'Liveness restarts hung containers; readiness gates traffic during warm-up or transient dependency outages.',
  array['Putting external DB checks in livenessProbe causing restart storms'],
  array['What is startupProbe used for on slow JVM apps?']
);

select pg_temp.seed_mcq(
  'ts-discriminated-union', 'typescript', 'ts-type-system-react',
  'What is the main advantage of a discriminated union for async UI state in TypeScript?',
  'Compare `{ status: "success"; data: T } | { status: "error"; message: string }` against separate optional booleans.',
  'medium', 'technical', null, null,
  array[
    'It reduces bundle size to zero bytes',
    'It makes impossible state combinations unrepresentable and narrows fields safely inside switch/if',
    'It automatically fetches API data',
    'It disables strictNullChecks'
  ], 2,
  'Option B: Eliminates contradictory flags (like isLoading=true AND error="...") with compile-time narrowing.',
  'Switching on the literal discriminant gives full IntelliSense and exhaustiveness checking via `never`.',
  array['Using separate boolean flags + nullable data for every async view'],
  array['How does exhaustive checking with `never` work?']
);

-- -----------------------------------------------------------------------------
-- 2. OPEN-ENDED / CONCEPTUAL / SYSTEM DESIGN / BEHAVIOURAL QUESTIONS
-- -----------------------------------------------------------------------------
select pg_temp.seed_open_q(
  'java-hashmap-internals-open', 'java', 'java-collections-internals',
  'Walk through HashMap.get() and put() internals step-by-step including resizing and collisions.',
  'Explain hashing, index calculation, equals/hashCode contract, Java 8 treeification, load factor, and resize.',
  'medium', 'conceptual', 'core', null, null,
  '1) Compute hash(key) with upper-bit spread: (h = key.hashCode()) ^ (h >>> 16). 2) Bucket index = (n - 1) & hash. 3) If empty insert node; else traverse list/tree checking equals(). 4) Update value if key matches, or append. 5) Convert list to red-black tree if count >= 8 AND capacity >= 64. 6) Resize (2x) when size > capacity * 0.75.',
  'Interviewers probe whether you truly understand bit-masking (requires power-of-2 capacity), mutation of keys after insert, and why HashMap is unsafe under concurrent resize.',
  array['Missing bit spreading or capacity >= 64 check'],
  array['How did Java 8 fix the Java 7 infinite-loop resize bug?', 'Compare HashMap with ConcurrentHashMap.']
);

select pg_temp.seed_open_q(
  'spring-request-lifecycle-open', 'spring-boot', 'spring-boot-rest-lifecycle',
  'Trace a complete HTTP request lifecycle in a Spring Boot REST API.',
  'Walk through everything from socket hit to serialized JSON response.',
  'medium', 'conceptual', 'technical', null, null,
  'Client -> Servlet Container (Tomcat) -> Filter Chain (CORS, Spring Security JWT filter) -> DispatcherServlet -> HandlerMapping -> HandlerInterceptor.preHandle -> HandlerAdapter -> @Valid argument resolution -> @RestController -> @Service -> @Repository (Hibernate/JDBC) -> HttpMessageConverter (Jackson JSON) -> postHandle/afterCompletion -> ExceptionHandler if thrown.',
  'Knowing the exact difference between Servlet Filters (outside Spring MVC context) and HandlerInterceptors (inside DispatcherServlet with handler metadata) is a strong SE-II signal.',
  array['Conflating Servlet Filters with Spring Interceptors'],
  array['Where does @RestControllerAdvice run?', 'Where do you attach a correlation/trace ID?']
);

select pg_temp.seed_open_q(
  'sd-url-shortener', 'system-design', 'hld-core-case-studies',
  'Design a scalable URL Shortener (TinyURL-style) supporting 100M active URLs.',
  'Cover requirements, API, DB schema, key generation, architecture, scaling, failures, and trade-offs.',
  'medium', 'system_design', 'architecture', null, null,
  'Requirements: create short URL (custom alias/TTL), redirect (302 for analytics vs 301 for browser caching). API: POST /v1/urls, GET /{code}. Schema: urls(code PK, long_url, user_id, expires_at, created_at). Key gen: base62 of distributed range ID (KGS / ZooKeeper / DB sequence ranges) avoiding hash collisions. Read path: CDN/Redis cache-aside -> replica DB. Write path: primary DB + rate limiter. Metrics: redirect p99 < 50ms.',
  'Call out 301 vs 302 trade-offs explicitly: 301 saves origin load via browser caching but breaks accurate click analytics.',
  array['Ignoring collision handling or analytics write amplification'],
  array['How do you prevent enumeration attacks?', 'How would you expire billions of links cleanly?']
);

select pg_temp.seed_open_q(
  'sd-notification-system', 'system-design', 'hld-core-case-studies',
  'Design a Multi-Channel Notification System (Email, SMS, Push, In-App).',
  'Design reliable fan-out with preferences, rate limits, retries, deduplication, and vendor fallback.',
  'hard', 'system_design', 'architecture', null, null,
  'API: POST /v1/notifications (Idempotency-Key). Flow: API -> Notification Service (validate + user preferences + rate limits) -> persist status -> Kafka/SQS per-channel priority queues -> dedicated Email/SMS/Push workers -> provider adapters (SES/Twilio/FCM) with circuit breaker & fallback -> DLQ on exhausted retries -> webhook delivery receipts.',
  'Separate critical transactional alerts (OTP) into high-priority queues from bulk marketing notifications so bursts never starve OTPs.',
  array['Sending synchronous provider HTTP calls inside the request thread'],
  array['How do you enforce per-user frequency caps?', 'How do you handle duplicate events?']
);

select pg_temp.seed_open_q(
  'sd-ecommerce-orders', 'system-design', 'hld-core-case-studies',
  'Design an E-Commerce Order Management System with Inventory & Payment Consistency.',
  'Handle flash sales, overselling prevention, idempotent checkout, and Saga compensation.',
  'hard', 'system_design', 'architecture', null, null,
  'Services: Order, Inventory, Payment, Notification (DB per service). Prevent overselling via atomic DB update (`UPDATE stock SET qty = qty - ? WHERE sku = ? AND qty >= ?`) or Redis reservation TTL. Orchestrated Saga: Order PENDING -> reserve stock -> charge payment -> Order CONFIRMED (on failure: release stock, refund/cancel). Transactional Outbox publishes events reliably to Kafka.',
  'Emphasize the dual-write problem: never update DB and publish Kafka in two unrelated calls—use the Outbox pattern.',
  array['Suggesting 2PC across microservices for web checkout'],
  array['How do you handle stale PENDING orders when users close checkout?']
);

select pg_temp.seed_open_q(
  'prod-incident-rca-scenario', 'production', 'observability-splunk-rca',
  'Production API p99 latency jumped from 150ms to 8 seconds after a release. How do you debug it?',
  'Walk through your systematic triage, Splunk/metrics checks, mitigation, and RCA.',
  'medium', 'scenario', 'production', null, null,
  '1) Mitigate first: check deployment correlation and consider immediate rollback/canary revert. 2) Narrow scope in Splunk/APM by endpoint, status, tenant, traceId. 3) Inspect RED metrics + JVM GC/heap/thread pool saturation + DB CPU/slow queries/lock waits + downstream timeouts. 4) Check recent SQL/ORM diffs (missing index, N+1, long transaction holding pool connection). 5) Verify fix and write blameless RCA with regression guardrails.',
  'Senior interviewers watch whether you stabilize customer impact first before deep-diving root cause.',
  array['Spending 30 minutes reading code before checking rollback/metrics'],
  array['What alerts would you add so customers never discover this first?']
);

select pg_temp.seed_open_q(
  'beh-production-issue-star', 'interview-prep', 'project-resume-star-prep',
  'Tell me about a critical production issue you owned and resolved (STAR format).',
  'Draft your own real ADP India incident story focusing on diagnosis, fix, and long-term prevention.',
  'medium', 'behavioural', 'behavioural', null, null,
  'Situation: Impacted service/SLA and severity. Task: Your explicit role during triage. Action: Specific Splunk logs, DB/code analysis, rollback/hotfix, communication, and post-incident hardening. Result: Recovery time, defect/latency improvement metric, and team adoption of the prevention check.',
  'Use real numbers and first-person ownership ("I traced...", "I added..."). Keep blame out of the narrative.',
  array['Speaking only in vague generalities without metrics or personal actions'],
  array['What would you do differently if it happened today?']
);

select pg_temp.seed_open_q(
  'beh-why-switching', 'interview-prep', 'project-resume-star-prep',
  'Why are you looking to switch from your current role?',
  'Craft a positive, forward-looking answer aligned to your SE-II / Full-Stack engineering goals.',
  'easy', 'behavioural', 'hr', null, null,
  'Frame around growth rather than grievances: appreciate your foundation at ADP India (Java/Spring Boot/React/AWS/production debugging), and share excitement to work on larger scale product engineering, deeper distributed systems, and higher ownership in an SE-II / Full-Stack role.',
  'Never criticize current managers or teammates; interviewers extrapolate attitude directly to their team.',
  array['Complaining about compensation, manager, or routine work negatively'],
  array['What are you looking for in your next engineering team?']
);

select pg_temp.seed_open_q(
  'ms-saga-vs-2pc', 'microservices', 'microservices-architecture-resilience',
  'Why do microservices typically prefer Saga over Two-Phase Commit (2PC)?',
  'Compare availability, locking, failure domains, and eventual consistency.',
  'medium', 'conceptual', 'architecture', null, null,
  '2PC blocks locks across multiple databases until the coordinator commits, hurting availability, throughput, and coupling heterogenous stores. Saga uses a sequence of local ACID transactions paired with compensating transactions for rollback, trading strong immediate consistency for high availability and scalability.',
  'Always mention that compensating actions must be idempotent and semantic (e.g., refund rather than hard-deleting an audit row).',
  array['Forgetting that Saga needs idempotent compensations'],
  array['When would you choose Orchestration vs Choreography?']
);

select pg_temp.seed_open_q(
  'react-perf-debug', 'react', 'react-hooks-rendering-perf',
  'A React dashboard table with 2,000 rows lags when typing in the search box. How do you fix it?',
  'Walk through profiling and targeted fixes.',
  'medium', 'scenario', 'technical', null, null,
  '1) Measure with React DevTools Profiler first. 2) Debounce search input / useDeferredValue / useTransition so typing stays responsive. 3) Memoize filtered rows with useMemo and move fast-changing input state closer to the input. 4) Virtualize rows (@tanstack/react-virtual) or switch to server-side pagination/search. 5) Memoize pure row components with stable callbacks.',
  'Always start by profiling rather than blindly sprinkling React.memo everywhere.',
  array['Adding useMemo/useCallback without checking what actually re-renders'],
  array['When does server-side pagination beat client virtualization?']
);

select pg_temp.seed_open_q(
  'java-concurrent-hashmap-design', 'java', 'java-collections-internals',
  'How does ConcurrentHashMap achieve thread-safety with much higher concurrency than Hashtable?',
  'Explain Java 8+ implementation details.',
  'hard', 'conceptual', 'technical', null, null,
  'Hashtable synchronizes every method on a single monitor lock (`this`). Java 8+ ConcurrentHashMap uses lock-free volatile reads (`get` acquires no lock), CAS (`compareAndSwap`) when inserting into an empty bucket, and fine-grained `synchronized` locking ONLY on the head node of the contended bucket on collisions.',
  'Note that ConcurrentHashMap forbids null keys and null values to avoid ambiguity between "key missing" and "value is null" under concurrency.',
  array['Describing Java 7 Segment locking as Java 8+ behavior'],
  array['Why are ConcurrentHashMap iterators weakly consistent?']
);

select pg_temp.seed_open_q(
  'sql-isolation-levels', 'sql', 'sql-indexing-acid-optimization',
  'Explain the four ANSI SQL transaction isolation levels and the anomalies they prevent.',
  'Cover Dirty Read, Non-Repeatable Read, Phantom Read, and PostgreSQL specifics.',
  'medium', 'conceptual', 'technical', null, null,
  'Read Uncommitted (allows dirty reads; Postgres behaves like Read Committed). Read Committed (prevents dirty reads; Postgres default). Repeatable Read (prevents dirty + non-repeatable; Postgres MVCC also prevents phantoms here via snapshot isolation). Serializable (full serializability, SSI in Postgres, may throw 40001 requiring retry).',
  'Mention MVCC (readers do not block writers, writers do not block readers) — huge bonus in Postgres interviews.',
  array['Ignoring PostgreSQL differences from textbook ANSI locking'],
  array['How do you handle serialization failure errors (SQLState 40001)?']
);

-- -----------------------------------------------------------------------------
-- 3. DSA PROBLEM BANK (82 Original Problems across all patterns & difficulties)
-- -----------------------------------------------------------------------------
insert into public.coding_problems (slug, title, topic_category, pattern, difficulty, summary, constraints_text, example_io, hint, target_time_complexity, target_space_complexity, week_number, sort_order) values
  -- Arrays & Hashing (10)
  ('two-sum-indices', 'Find Two Indices Summing to Target', 'Arrays', 'Hashing', 'easy', 'Given an unsorted integer array and a target, return indices of two distinct elements summing to target.', '2 <= n <= 10^5', 'nums=[2,7,11,15], target=9 -> [0,1]', 'Store seen value -> index in a HashMap while scanning once.', 'O(n)', 'O(n)', 1, 1),
  ('detect-duplicate', 'Contains Duplicate Value', 'Arrays', 'Hashing', 'easy', 'Return true if any integer appears at least twice in the array.', '1 <= n <= 10^5', '[1,2,3,1] -> true', 'Use a HashSet and stop on first existing membership.', 'O(n)', 'O(n)', 1, 2),
  ('product-except-self', 'Product of Array Except Self', 'Arrays', 'Prefix/Suffix', 'medium', 'Return array where output[i] equals product of all elements except nums[i] without division.', '2 <= n <= 10^5', '[1,2,3,4] -> [24,12,8,6]', 'Do a prefix product pass left-to-right then suffix multiplier right-to-left.', 'O(n)', 'O(1) extra', 1, 3),
  ('group-anagrams-list', 'Group Words by Anagram Class', 'Hashing', 'Frequency Signature', 'medium', 'Partition an array of lowercase strings into groups that share identical character counts.', '1 <= n <= 10^4', '["eat","tea","tan","ate","nat","bat"] -> 3 groups', 'Key by 26-letter frequency string or sorted characters.', 'O(n * k)', 'O(n * k)', 1, 4),
  ('top-k-frequent-nums', 'Top K Most Frequent Elements', 'Hashing', 'Bucket Sort / Heap', 'medium', 'Return the k integers with highest frequency in any order.', '1 <= k <= unique <= 10^5', '[1,1,1,2,2,3], k=2 -> [1,2]', 'Bucket elements by frequency (0..n) for linear time.', 'O(n)', 'O(n)', 1, 5),
  ('longest-consecutive-run', 'Longest Consecutive Integer Streak', 'Hashing', 'HashSet Expansion', 'medium', 'Find length of longest consecutive integer sequence in an unsorted array in linear time.', '0 <= n <= 10^5', '[100,4,200,1,3,2] -> 4', 'Start counting only from numbers where (num - 1) is NOT in the set.', 'O(n)', 'O(n)', 1, 6),
  ('subarray-sum-equals-k', 'Count Subarrays Summing to K', 'Arrays', 'Prefix Sum + HashMap', 'medium', 'Count contiguous subarrays whose elements sum to k (array may include negatives).', '1 <= n <= 2*10^4', '[1,1,1], k=2 -> 2', 'Track running prefixSum frequency map seeded with {0:1}.', 'O(n)', 'O(n)', 1, 7),
  ('kadane-max-subarray', 'Maximum Sum Contiguous Subarray', 'Arrays', 'Kadane Algorithm', 'medium', 'Find the largest sum of any non-empty contiguous subarray.', '1 <= n <= 10^5', '[-2,1,-3,4,-1,2,1,-5,4] -> 6', 'Reset running sum when current element alone beats extending.', 'O(n)', 'O(1)', 1, 8),
  ('merge-overlapping-intervals', 'Merge Overlapping Intervals', 'Arrays', 'Sorting + Intervals', 'medium', 'Merge all overlapping [start, end] intervals and return disjoint intervals.', '1 <= n <= 10^4', '[[1,3],[2,6],[8,10]] -> [[1,6],[8,10]]', 'Sort by start time and merge if current.start <= prev.end.', 'O(n log n)', 'O(n)', 1, 9),
  ('first-missing-positive-int', 'Smallest Missing Positive Integer', 'Arrays', 'Cyclic Index Placement', 'hard', 'Find the smallest positive integer absent from an unsorted array in O(n) time and O(1) space.', '1 <= n <= 10^5', '[3,4,-1,1] -> 2', 'Swap each value v in [1..n] to index v-1.', 'O(n)', 'O(1)', 1, 10),

  -- Strings (6)
  ('valid-anagram-check', 'Check Two Strings Are Anagrams', 'Strings', 'Frequency Array', 'easy', 'Return true if string t is a character permutation of string s.', '1 <= len <= 5*10^4', '"anagram", "nagaram" -> true', 'Single int[26] array incrementing for s and decrementing for t.', 'O(n)', 'O(1)', 1, 11),
  ('valid-palindrome-clean', 'Alphanumeric Palindrome Check', 'Strings', 'Two Pointers', 'easy', 'Check whether string reads identically forward/backward ignoring punctuation and case.', '1 <= len <= 2*10^5', '"A man, a plan, a canal: Panama" -> true', 'Advance two pointers skipping non-alphanumerics.', 'O(n)', 'O(1)', 1, 12),
  ('longest-palindromic-sub', 'Longest Palindromic Substring', 'Strings', 'Expand Around Center', 'medium', 'Return the longest palindromic contiguous substring.', '1 <= len <= 1000', '"babad" -> "bab"', 'Expand odd and even centers from each index.', 'O(n^2)', 'O(1)', 1, 13),
  ('encode-decode-string-list', 'Length-Prefixed String Serialization', 'Strings', 'Framing Protocol', 'medium', 'Encode a list of arbitrary strings into one string and decode it losslessly.', 'Any UTF chars', '["a#b","c"] -> ["a#b","c"]', 'Prefix each string with length + delimiter (e.g., 3#a#b).', 'O(N)', 'O(N)', 1, 14),
  ('string-compression-inplace', 'Run-Length String Compression', 'Strings', 'Two Pointers', 'medium', 'Compress repeated consecutive characters in-place returning new length.', '1 <= len <= 2000', '["a","a","b","b","c","c","c"] -> 6', 'Use separate read and write indices.', 'O(n)', 'O(1)', 1, 15),
  ('word-pattern-bijection', 'Bijective Word Pattern Match', 'Strings', 'Dual HashMap', 'easy', 'Verify a pattern string maps 1-to-1 onto space-separated words.', '1 <= len <= 300', '"abba", "dog cat cat dog" -> true', 'Check both char->word and word->char maps.', 'O(n)', 'O(n)', 1, 16),

  -- Two Pointers & Sliding Window (10)
  ('two-sum-sorted-arr', 'Two Sum on Sorted Array', 'Two Pointers', 'Converging Pointers', 'easy', 'Return 1-based indices of two numbers summing to target in a sorted array.', 'O(1) space', '[2,7,11,15], 9 -> [1,2]', 'Move left up if sum < target, right down if sum > target.', 'O(n)', 'O(1)', 1, 17),
  ('three-sum-zero', 'All Unique Triplets Summing to Zero', 'Two Pointers', 'Sort + Two Pointers', 'medium', 'Find all unique triplets [a,b,c] with sum zero without duplicate tuples.', '3 <= n <= 3000', '[-1,0,1,2,-1,-4] -> [[-1,-1,2],[-1,0,1]]', 'Fix i, run two pointers, skip adjacent duplicates.', 'O(n^2)', 'O(1) extra', 1, 18),
  ('container-most-water', 'Maximum Water Container Area', 'Two Pointers', 'Greedy Shrink', 'medium', 'Pick two vertical lines maximizing trapped water area.', '2 <= n <= 10^5', '[1,8,6,2,5,4,8,3,7] -> 49', 'Always move the pointer pointing to the shorter wall.', 'O(n)', 'O(1)', 1, 19),
  ('trapping-rain-water', 'Total Trapped Rain Water', 'Two Pointers', 'Prefix Max / Pointers', 'hard', 'Compute total water held between elevation bars after rain.', '1 <= n <= 2*10^4', '[0,1,0,2,1,0,1,3,2,1,2,1] -> 6', 'Track leftMax and rightMax moving the smaller boundary inward.', 'O(n)', 'O(1)', 1, 20),
  ('best-time-stock', 'Single Buy-Sell Stock Max Profit', 'Sliding Window', 'Running Min', 'easy', 'Maximize profit from one buy followed by one later sell.', '1 <= n <= 10^5', '[7,1,5,3,6,4] -> 5', 'Track minimum price seen and update best difference.', 'O(n)', 'O(1)', 1, 21),
  ('longest-unique-substr', 'Longest Substring Without Repeats', 'Sliding Window', 'Variable Window', 'medium', 'Find length of longest substring containing all unique characters.', '0 <= len <= 5*10^4', '"abcabcbb" -> 3', 'Shrink left past last seen index of duplicate char.', 'O(n)', 'O(min(n, charset))', 1, 22),
  ('longest-repeating-replace', 'Longest Substring With K Replacements', 'Sliding Window', 'Freq Window', 'medium', 'Return max substring length made uniform with at most k char replacements.', '1 <= len <= 10^5', '"AABABBA", k=1 -> 4', 'Window is valid while (len - maxFreq) <= k.', 'O(n)', 'O(1)', 1, 23),
  ('permutation-in-string', 'Check String Permutation Window', 'Sliding Window', 'Fixed Window', 'medium', 'Determine if any permutation of s1 exists as a substring in s2.', '1 <= len <= 10^4', '"ab", "eidbaooo" -> true', 'Maintain fixed-size window counts comparing matches.', 'O(n)', 'O(1)', 1, 24),
  ('min-window-substring', 'Minimum Covering Substring Window', 'Sliding Window', 'Need/Have Window', 'hard', 'Find smallest substring of s covering every character count of t.', '1 <= len <= 10^5', '"ADOBECODEBANC", "ABC" -> "BANC"', 'Expand right until satisfied, greedily shrink left.', 'O(n + m)', 'O(charset)', 1, 25),
  ('sliding-window-maximum', 'Maximum in Every K-Size Window', 'Sliding Window', 'Monotonic Deque', 'hard', 'Return the max value inside each contiguous window of size k.', '1 <= k <= n <= 10^5', '[1,3,-1,-3,5,3,6,7], k=3 -> [3,3,5,5,6,7]', 'Keep deque indices in decreasing value order.', 'O(n)', 'O(k)', 1, 26),

  -- Binary Search & Sorting (8)
  ('binary-search-classic', 'Classic Target Binary Search', 'Binary Search', 'Halving', 'easy', 'Locate target index in sorted array or return -1.', '1 <= n <= 10^4', '[-1,0,3,5,9,12], 9 -> 4', 'Use mid = lo + (hi - lo) / 2 to avoid overflow.', 'O(log n)', 'O(1)', 2, 27),
  ('search-rotated-sorted', 'Search in Rotated Sorted Array', 'Binary Search', 'Sorted Half Detection', 'medium', 'Find target in an ascending distinct array rotated at an unknown pivot.', '1 <= n <= 5000', '[4,5,6,7,0,1,2], 0 -> 4', 'At least one half around mid is strictly sorted.', 'O(log n)', 'O(1)', 2, 28),
  ('find-min-rotated', 'Minimum Element in Rotated Array', 'Binary Search', 'Boundary Search', 'medium', 'Find the minimum value in a rotated sorted distinct array.', '1 <= n <= 5000', '[3,4,5,1,2] -> 1', 'Compare nums[mid] against nums[hi].', 'O(log n)', 'O(1)', 2, 29),
  ('koko-bananas-rate', 'Minimum Eating Speed Within H Hours', 'Binary Search', 'Search on Answer', 'medium', 'Find minimum integer speed k to finish all piles within h hours.', '1 <= n <= 10^4', '[3,6,7,11], h=8 -> 4', 'Feasibility predicate is monotonic in k.', 'O(n log max)', 'O(1)', 2, 30),
  ('ship-capacity-days', 'Minimum Ship Capacity in D Days', 'Binary Search', 'Search on Answer', 'medium', 'Find minimum weight capacity to ship ordered packages within D days.', '1 <= n <= 5*10^4', '[1..10], D=5 -> 15', 'Search [max(weights), sum(weights)].', 'O(n log sum)', 'O(1)', 2, 31),
  ('sort-colors-dutch', 'Three-Way Partition (0, 1, 2)', 'Sorting', 'Dutch National Flag', 'medium', 'Sort an array containing only 0, 1, 2 in one in-place pass.', '1 <= n <= 300', '[2,0,2,1,1,0] -> [0,0,1,1,2,2]', 'Maintain low, mid, high pointers.', 'O(n)', 'O(1)', 2, 32),
  ('kth-largest-quickselect', 'Kth Largest Element Unsorted', 'Sorting', 'Quickselect / Heap', 'medium', 'Return the k-th largest value without fully sorting the array.', '1 <= k <= n <= 10^5', '[3,2,1,5,6,4], k=2 -> 5', 'Use min-heap of size k or randomized Quickselect.', 'O(n) avg', 'O(1)', 2, 33),
  ('median-two-sorted', 'Median of Two Sorted Arrays', 'Binary Search', 'Partition Search', 'hard', 'Compute combined median of two sorted arrays in logarithmic time.', '0 <= m,n <= 1000', '[1,3], [2] -> 2.0', 'Binary search partition index on the shorter array.', 'O(log min(m,n))', 'O(1)', 2, 34),

  -- Stack & Queue (7)
  ('valid-parentheses', 'Balanced Bracket Validation', 'Stack', 'Matching Stack', 'easy', 'Verify parentheses, braces, and brackets close in valid LIFO order.', '1 <= len <= 10^4', '"()[]{}" -> true', 'Push expected closing char or verify popped opener.', 'O(n)', 'O(n)', 2, 35),
  ('min-stack-o1', 'Stack With O(1) Minimum Lookup', 'Stack', 'Auxiliary Min', 'medium', 'Implement push, pop, top, and getMin all in constant time.', '3*10^4 ops', 'push(-2),push(0),getMin()->-2', 'Store (val, minSoFar) pairs on the stack.', 'O(1)', 'O(n)', 2, 36),
  ('daily-temperatures', 'Days Until Warmer Temperature', 'Stack', 'Monotonic Stack', 'medium', 'For each day compute how many days until a strictly warmer temperature.', '1 <= n <= 10^5', '[73,74,75,71,69,72,76,73] -> [1,1,4,2,1,1,0,0]', 'Keep decreasing stack of unresolved indices.', 'O(n)', 'O(n)', 2, 37),
  ('next-greater-circular', 'Next Greater Element (Circular)', 'Stack', 'Monotonic Stack', 'medium', 'Find the next strictly greater element looping around the array once.', '1 <= n <= 10^4', '[1,2,1] -> [2,-1,2]', 'Iterate i from 0 to 2n - 1 using i % n.', 'O(n)', 'O(n)', 2, 38),
  ('car-fleet-count', 'Count Arriving Car Fleets', 'Stack', 'Sort + Stack', 'medium', 'Determine how many fleets arrive at destination when faster cars cannot pass.', '1 <= n <= 10^5', 'target=12 -> 3', 'Sort by position descending and compare arrival times.', 'O(n log n)', 'O(n)', 2, 39),
  ('largest-rect-histogram', 'Largest Rectangle in Histogram', 'Stack', 'Monotonic Stack', 'hard', 'Compute maximum rectangular area formed by contiguous histogram bars.', '1 <= n <= 10^5', '[2,1,5,6,2,3] -> 10', 'Pop taller bars when a shorter bar bounds their right edge.', 'O(n)', 'O(n)', 2, 40),
  ('queue-using-two-stacks', 'FIFO Queue Using Two Stacks', 'Queue', 'Amortized Transfer', 'easy', 'Implement push, pop, peek, and empty queue operations using only stacks.', '100 ops', 'push(1),push(2),pop()->1', 'Move inStack to outStack only when outStack is empty.', 'O(1) amort', 'O(n)', 2, 41),

  -- Linked Lists (7)
  ('reverse-linked-list', 'Reverse Singly Linked List', 'Linked Lists', 'Iterative Pointers', 'easy', 'Reverse a singly linked list in-place returning the new head.', '0 <= n <= 5000', '1->2->3 -> 3->2->1', 'Save next, flip curr.next = prev, advance both.', 'O(n)', 'O(1)', 2, 42),
  ('merge-two-sorted-lists', 'Merge Two Sorted Linked Lists', 'Linked Lists', 'Dummy Head', 'easy', 'Splice two ascending linked lists into one sorted list.', '0 <= n <= 50', '1->2->4, 1->3->4 -> 1->1->2->3->4->4', 'Use a sentinel dummy node to avoid head special cases.', 'O(n+m)', 'O(1)', 2, 43),
  ('detect-list-cycle', 'Detect Cycle in Linked List', 'Linked Lists', 'Floyd Tortoise-Hare', 'easy', 'Return true if a cycle exists anywhere in the linked list.', '0 <= n <= 10^4', 'tail->node1 -> true', 'Advance slow by 1 and fast by 2; check collision.', 'O(n)', 'O(1)', 2, 44),
  ('remove-nth-from-end', 'Remove Nth Node From End', 'Linked Lists', 'Fast-Slow Gap', 'medium', 'Delete the nth node from the tail in one traversal.', '1 <= n <= len', '1->2->3->4->5, n=2 -> 1->2->3->5', 'Start fast n+1 steps ahead of slow from dummy node.', 'O(n)', 'O(1)', 2, 45),
  ('reorder-linked-list', 'Fold Linked List Alternating', 'Linked Lists', 'Mid + Reverse + Merge', 'medium', 'Reorder L0->L1->...->Ln to L0->Ln->L1->Ln-1...', '1 <= n <= 5*10^4', '1->2->3->4 -> 1->4->2->3', 'Find middle, reverse second half, interleave.', 'O(n)', 'O(1)', 2, 46),
  ('lru-cache-design', 'Design Thread-Ready LRU Cache', 'Linked Lists', 'HashMap + Doubly List', 'medium', 'Implement O(1) get and put evicting the least recently used entry.', '1 <= cap <= 3000', 'cap=2, get/put ops', 'Pair HashMap<Key, Node> with sentinel doubly linked list.', 'O(1)', 'O(cap)', 2, 47),
  ('merge-k-sorted-lists', 'Merge K Sorted Linked Lists', 'Linked Lists', 'Min-Heap K-Way', 'hard', 'Combine k sorted linked lists into a single sorted list.', '0 <= k <= 10^4', '[[1,4,5],[1,3,4],[2,6]]', 'Push non-null list heads into a min-heap.', 'O(N log k)', 'O(k)', 2, 48),

  -- Trees & BST (9)
  ('invert-binary-tree', 'Invert Binary Tree Mirror', 'Trees', 'DFS Recursion', 'easy', 'Swap left and right subtrees of every node in a binary tree.', '0 <= n <= 100', '[4,2,7] -> [4,7,2]', 'Recursively swap children post- or pre-order.', 'O(n)', 'O(h)', 2, 49),
  ('max-depth-tree', 'Maximum Binary Tree Depth', 'Trees', 'DFS / BFS', 'easy', 'Compute longest root-to-leaf node count.', '0 <= n <= 10^4', '[3,9,20,null,null,15,7] -> 3', 'Return 1 + max(depth(left), depth(right)).', 'O(n)', 'O(h)', 2, 50),
  ('diameter-binary-tree', 'Binary Tree Longest Path Diameter', 'Trees', 'Post-Order DFS', 'easy', 'Find edge count of longest path between any two nodes.', '1 <= n <= 10^4', '[1,2,3,4,5] -> 3', 'Update global max with leftHeight + rightHeight at every node.', 'O(n)', 'O(h)', 2, 51),
  ('level-order-traversal', 'Binary Tree Level Order BFS', 'Trees', 'Queue BFS', 'medium', 'Group tree node values level by level from root downward.', '0 <= n <= 2000', '[3,9,20] -> [[3],[9,20]]', 'Snapshot queue.size() per level loop.', 'O(n)', 'O(w)', 2, 52),
  ('validate-bst-bounds', 'Validate Binary Search Tree', 'Binary Search Trees', 'Min/Max Range DFS', 'medium', 'Verify every node obeys strict BST ordering across all ancestors.', '1 <= n <= 10^4', '[5,1,4,null,null,3,6] -> false', 'Pass (min, max) long bounds down recursively.', 'O(n)', 'O(h)', 2, 53),
  ('lca-bst-node', 'Lowest Common Ancestor in BST', 'Binary Search Trees', 'BST Property', 'medium', 'Find deepest node having both p and q as descendants in a BST.', '2 <= n <= 10^5', 'root=6,p=2,q=8 -> 6', 'Branch left if both < node, right if both > node.', 'O(h)', 'O(1)', 2, 54),
  ('kth-smallest-bst', 'Kth Smallest Node in BST', 'Binary Search Trees', 'Inorder Traversal', 'medium', 'Return the k-th smallest value in a Binary Search Tree.', '1 <= k <= n <= 10^4', '[3,1,4,null,2], k=1 -> 1', 'Iterative inorder stops early when count hits k.', 'O(h + k)', 'O(h)', 2, 55),
  ('build-tree-pre-in', 'Reconstruct Tree From Preorder & Inorder', 'Trees', 'Divide & Conquer', 'medium', 'Build original binary tree given unique preorder and inorder arrays.', '1 <= n <= 3000', 'pre=[3,9,20], in=[9,3,20]', 'Map inorder value -> index for O(1) root splits.', 'O(n)', 'O(n)', 2, 56),
  ('max-path-sum-tree', 'Binary Tree Maximum Path Sum', 'Trees', 'Post-Order Gain', 'hard', 'Find maximum sum along any simple path between two tree nodes.', '1 <= n <= 3*10^4', '[-10,9,20,null,null,15,7] -> 42', 'Clamp child gains at 0 when propagating upward.', 'O(n)', 'O(h)', 2, 57),

  -- Heaps (5)
  ('kth-largest-stream', 'Kth Largest in Data Stream', 'Heaps', 'Min-Heap Size K', 'easy', 'Maintain class returning k-th largest number after every stream insert.', '1 <= k <= 10^4', 'k=3, add(4)->4', 'Keep only top k items inside a min-heap.', 'O(log k)', 'O(k)', 2, 58),
  ('k-closest-points', 'K Closest Points to Origin', 'Heaps', 'Max-Heap Size K', 'medium', 'Return k points with smallest Euclidean distance to (0,0).', '1 <= k <= n <= 10^4', '[[1,3],[-2,2]], k=1 -> [[-2,2]]', 'Compare squared distances avoiding sqrt().', 'O(n log k)', 'O(k)', 2, 59),
  ('task-scheduler-cooldown', 'CPU Task Scheduler With Cooldown', 'Heaps', 'Max-Heap + Cooldown Queue', 'medium', 'Compute minimum intervals to run tasks with cooldown n between identical types.', '1 <= tasks <= 10^4', '["A","A","A","B","B","B"], n=2 -> 8', 'Pick highest remaining freq task available from heap.', 'O(n)', 'O(1)', 2, 60),
  ('merge-k-intervals-rooms', 'Minimum Meeting Rooms Required', 'Heaps', 'Sort + Min-Heap', 'medium', 'Given meeting intervals, find minimum conference rooms needed simultaneously.', '1 <= n <= 10^4', '[[0,30],[5,10],[15,20]] -> 2', 'Track earliest ending room in a min-heap.', 'O(n log n)', 'O(n)', 2, 61),
  ('median-from-stream', 'Running Median From Data Stream', 'Heaps', 'Two Heaps', 'hard', 'Support addNum and findMedian efficiently for an unbounded stream.', '5*10^4 ops', 'add(1),add(2),median()->1.5', 'Balance lower max-heap and upper min-heap sizes within 1.', 'O(log n)', 'O(n)', 2, 62),

  -- Graphs (8)
  ('number-of-islands', 'Count Connected Land Islands', 'Graphs', 'Grid DFS / BFS', 'medium', 'Count 4-directionally connected components of "1"s in a binary grid.', '1 <= m,n <= 300', '3x3 grid -> 1', 'Mark visited cells in-place or via boolean matrix.', 'O(mn)', 'O(mn)', 2, 63),
  ('clone-graph-deep', 'Deep Clone Connected Undirected Graph', 'Graphs', 'DFS + HashMap', 'medium', 'Return a deep copy of a graph given a reference node.', '0 <= n <= 100', 'adjList -> cloned adjList', 'Map original node -> cloned node before recursing neighbors.', 'O(V+E)', 'O(V)', 2, 64),
  ('rotting-oranges-bfs', 'Multi-Source Fresh Orange Decay', 'Graphs', 'Multi-Source BFS', 'medium', 'Return minutes until all fresh oranges rot or -1 if unreachable.', '1 <= m,n <= 10', '[[2,1,1],[1,1,0],[0,1,1]] -> 4', 'Enqueue all initial rotten cells at minute 0.', 'O(mn)', 'O(mn)', 2, 65),
  ('course-schedule-cycle', 'Detect Course Prerequisite Feasibility', 'Graphs', 'Topological Sort / Kahn', 'medium', 'Determine whether all courses can be finished given prerequisites.', '1 <= n <= 2000', 'n=2, [[1,0]] -> true', 'Check if Kahn indegree BFS visits all n nodes.', 'O(V+E)', 'O(V+E)', 2, 66),
  ('course-schedule-order', 'Valid Course Completion Order', 'Graphs', 'Topological Sort', 'medium', 'Return a valid ordering of courses or empty array if a cycle exists.', '1 <= n <= 2000', 'n=4 -> [0,2,1,3]', 'Append popped zero-indegree nodes to result list.', 'O(V+E)', 'O(V+E)', 2, 67),
  ('redundant-connection-uf', 'Find Redundant Cycle-Creating Edge', 'Graphs', 'Union-Find (DSU)', 'medium', 'Return the last edge that creates a cycle in an initially acyclic graph.', '3 <= n <= 1000', '[[1,2],[1,3],[2,3]] -> [2,3]', 'Use path compression + union by rank.', 'O(n * alpha)', 'O(n)', 2, 68),
  ('network-delay-dijkstra', 'Shortest Signal Broadcast Time', 'Graphs', 'Dijkstra Min-Heap', 'medium', 'Find time for a signal from source k to reach all n nodes on weighted directed edges.', '1 <= n <= 100', 'times=[[2,1,1],[2,3,1],[3,4,1]],k=2 -> 2', 'Relax edges greedily via min-heap of (dist, node).', 'O(E log V)', 'O(V+E)', 2, 69),
  ('word-ladder-shortest', 'Shortest Single-Letter Word Ladder', 'Graphs', 'BFS Shortest Path', 'hard', 'Return min transformation steps from beginWord to endWord changing 1 letter at a time.', '1 <= dict <= 5000', '"hit"->"cog" -> 5', 'Bucket words by wildcard patterns like h*t.', 'O(N * L^2)', 'O(N * L^2)', 2, 70),

  -- Recursion & Backtracking (5)
  ('subsets-power-set', 'Generate All Unique Subsets', 'Backtracking', 'Include/Exclude DFS', 'medium', 'Return the power set of distinct integers without duplicates.', '1 <= n <= 10', '[1,2,3] -> 8 subsets', 'Snapshot path at every recursion entry.', 'O(n * 2^n)', 'O(n)', 2, 71),
  ('combination-sum-reuse', 'Combinations Summing to Target (Reuse)', 'Backtracking', 'Unbounded Choice DFS', 'medium', 'Find unique combinations summing to target with unlimited reuse.', '1 <= n <= 30', '[2,3,6,7], 7 -> [[2,2,3],[7]]', 'Recurse keeping same start index when reusing.', 'O(2^T)', 'O(T)', 2, 72),
  ('permutations-distinct', 'Generate All Array Permutations', 'Backtracking', 'Swap / Used Set', 'medium', 'Return all possible orderings of distinct integers.', '1 <= n <= 6', '[1,2,3] -> 6 perms', 'Track boolean used[] array and backtrack cleanly.', 'O(n * n!)', 'O(n)', 2, 73),
  ('word-search-grid', 'Search Word Path Inside Grid', 'Backtracking', 'Grid DFS Backtrack', 'medium', 'Check whether a word exists via adjacent unvisited grid cells.', '1 <= m,n <= 6', 'board + "ABCCED" -> true', 'Temporarily mark visited cell and restore on return.', 'O(mn * 3^L)', 'O(L)', 2, 74),
  ('n-queens-placement', 'Place N Non-Attacking Queens', 'Backtracking', 'Constraint Pruning', 'hard', 'Return all valid N x N board placements with no shared row/col/diagonal.', '1 <= n <= 9', 'n=4 -> 2 boards', 'Track cols, (r-c), and (r+c) sets in O(1).', 'O(n!)', 'O(n^2)', 2, 75),

  -- Dynamic Programming (7)
  ('climbing-stairs-dp', 'Ways to Climb N Stairs', 'Dynamic Programming', '1D Fibonacci DP', 'easy', 'Count distinct ways to reach step n taking 1 or 2 steps at a time.', '1 <= n <= 45', 'n=3 -> 3', 'dp[i] = dp[i-1] + dp[i-2] with O(1) rolling vars.', 'O(n)', 'O(1)', 2, 76),
  ('house-robber-1d', 'Max Non-Adjacent Sum (Linear)', 'Dynamic Programming', '1D Take/Skip DP', 'medium', 'Maximize sum of non-adjacent positive values in an array.', '1 <= n <= 100', '[2,7,9,3,1] -> 12', 'dp[i] = max(dp[i-1], nums[i] + dp[i-2]).', 'O(n)', 'O(1)', 2, 77),
  ('coin-change-min', 'Fewest Coins to Make Amount', 'Dynamic Programming', 'Unbounded Knapsack', 'medium', 'Compute minimum coins needed for target amount or -1.', '0 <= amount <= 10^4', '[1,2,5], 11 -> 3', 'dp[a] = min(dp[a], 1 + dp[a - coin]).', 'O(amount * n)', 'O(amount)', 2, 78),
  ('longest-increasing-subseq', 'Longest Strictly Increasing Subsequence', 'Dynamic Programming', '1D DP / Patience Sort', 'medium', 'Return length of longest strictly increasing subsequence.', '1 <= n <= 2500', '[10,9,2,5,3,7,101,18] -> 4', 'Binary search tails array for O(n log n).', 'O(n log n)', 'O(n)', 2, 79),
  ('word-break-dict', 'Segment String Using Dictionary Words', 'Dynamic Programming', 'Prefix DP', 'medium', 'Determine if s can be segmented into space-separated dictionary words.', '1 <= len <= 300', '"switchready", ["switch","ready"] -> true', 'dp[i] is true if any dp[j] && s[j..i) is in dict.', 'O(n^2)', 'O(n)', 2, 80),
  ('longest-common-subseq', 'Longest Common Subsequence (LCS)', 'Dynamic Programming', '2D Grid DP', 'medium', 'Find length of longest subsequence shared by two strings.', '1 <= len <= 1000', '"abcde", "ace" -> 3', 'Match adds 1 + diagonal; mismatch takes max(up, left).', 'O(mn)', 'O(min(m,n))', 2, 81),
  ('edit-distance-ops', 'Minimum String Edit Distance', 'Dynamic Programming', '2D String DP', 'medium', 'Return minimum insert/delete/replace ops transforming word1 to word2.', '0 <= len <= 500', '"horse", "ros" -> 3', '1 + min(insert, delete, replace) when chars differ.', 'O(mn)', 'O(mn)', 2, 82)
on conflict (slug) do update set
  title = excluded.title,
  summary = excluded.summary,
  difficulty = excluded.difficulty;

-- -----------------------------------------------------------------------------
-- 4. CURATED SAMPLE KNOWLEDGE TESTS (Global, user_id IS NULL)
-- -----------------------------------------------------------------------------
insert into public.tests (id, user_id, title, description, category, technology_id, difficulty, duration_minutes, negative_marking, randomize_questions, is_published)
select
  '11111111-1111-4111-8111-111111111101'::uuid, null,
  'Java Core & Concurrency Check',
  'Test your command of HashMap internals, Strings, Streams, volatile atomicity, and Java 21 virtual threads.',
  'Java Core', t.id, 'mixed', 15, 0, true, true
from public.technologies t where t.slug = 'java'
on conflict (id) do nothing;

insert into public.tests (id, user_id, title, description, category, technology_id, difficulty, duration_minutes, negative_marking, randomize_questions, is_published)
select
  '11111111-1111-4111-8111-111111111102'::uuid, null,
  'Spring Boot, JPA & SQL Readiness',
  'Server-scored check covering @Transactional proxies, constructor DI, N+1 fixes, HAVING, composite indexes, and window functions.',
  'Backend & SQL', t.id, 'mixed', 15, 0, true, true
from public.technologies t where t.slug = 'spring-boot'
on conflict (id) do nothing;

insert into public.tests (id, user_id, title, description, category, technology_id, difficulty, duration_minutes, negative_marking, randomize_questions, is_published)
select
  '11111111-1111-4111-8111-111111111103'::uuid, null,
  'Full-Stack & Distributed Systems Sprint',
  'Cross-stack assessment across JS event loop, TypeScript, React/RTK, Kafka, Redis, Idempotency, AWS, and Kubernetes.',
  'Full Stack', null, 'mixed', 20, 0.25, true, true
on conflict (id) do nothing;

-- Attach questions to tests
insert into public.test_questions (test_id, question_id, sort_order, marks)
select '11111111-1111-4111-8111-111111111101'::uuid, q.id, row_number() over (order by q.slug), 1
from public.questions q
where q.slug in ('java-hashmap-treeify','java-volatile-atomicity','java-string-pool-eq','java-stream-lazy','java-virtual-threads-use')
on conflict do nothing;

insert into public.test_questions (test_id, question_id, sort_order, marks)
select '11111111-1111-4111-8111-111111111102'::uuid, q.id, row_number() over (order by q.slug), 1
from public.questions q
where q.slug in ('spring-transactional-self','spring-constructor-di','hibernate-nplus1-fix','sql-where-vs-having','sql-composite-index-order','sql-window-dense-rank')
on conflict do nothing;

insert into public.test_questions (test_id, question_id, sort_order, marks)
select '11111111-1111-4111-8111-111111111103'::uuid, q.id, row_number() over (order by q.slug), 1
from public.questions q
where q.slug in ('kafka-consumer-parallelism','redis-cache-aside-update','ms-idempotency-retry','js-event-loop-order','react-key-index','react-rtk-vs-rq','aws-rds-security','k8s-readiness-vs-liveness','ts-discriminated-union')
on conflict do nothing;
