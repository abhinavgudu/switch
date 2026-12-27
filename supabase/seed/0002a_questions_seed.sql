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
    'Phantom read â€” fix with SERIALIZABLE isolation',
    'N+1 select problem â€” fix with JOIN FETCH, @EntityGraph, or @BatchSize',
    'Dirty check overflow â€” fix by disabling transactions',
    'L2 cache deadlock â€” fix by removing primary keys'
  ], 2,
  'Option B: N+1 select problem â€” resolve with JOIN FETCH / @EntityGraph / batch fetching.',
  '1 query fetches the N parent orders, and N lazy queries fetch each order items collection. Batch fetching or JOIN FETCH collapses this to 1â€“2 queries.',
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
  array['0 idle â€” partitions split dynamically', '2 consumers stay idle', '4 consumers stay idle', 'All 6 stop rebalancing'], 2,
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
  'Emphasize the dual-write problem: never update DB and publish Kafka in two unrelated callsâ€”use the Outbox pattern.',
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
  'Mention MVCC (readers do not block writers, writers do not block readers) â€” huge bonus in Postgres interviews.',
  array['Ignoring PostgreSQL differences from textbook ANSI locking'],
  array['How do you handle serialization failure errors (SQLState 40001)?']
);

-- -----------------------------------------------------------------------------
