# Provider Contract Verification Checklist

Complete this for every external provider before production integration.

## Provider identity and rights
- [ ] Official provider name and documentation URL recorded.
- [ ] Dataset/resource/endpoint ID recorded.
- [ ] Terms, licence, attribution, commercial-use limitations and retention rights reviewed.
- [ ] Authentication method and credential storage documented.
- [ ] Quotas, rate limits and burst limits confirmed.

## Data contract
- [ ] Schema captured from a live authorized response.
- [ ] Every field has a definition, unit and nullability rule.
- [ ] Timestamp semantics and timezone confirmed.
- [ ] Geographic/station coverage confirmed for target localities.
- [ ] Observation vs forecast vs historical semantics documented.
- [ ] Averaging period or model horizon documented.
- [ ] Sentinel values, missing values and abnormal values documented.
- [ ] Version/change policy understood.

## Reliability
- [ ] Timeout and retry policy set.
- [ ] `Retry-After` and quota errors handled.
- [ ] Cache policy is compliant with provider terms.
- [ ] Stale data is never labelled live.
- [ ] Provider outage fallback tested.
- [ ] Payload size and concurrency bounded.

## Tests and operations
- [ ] Contract/schema tests created.
- [ ] Unit/normalization tests created.
- [ ] Malformed, missing and abnormal payload tests created.
- [ ] Monitoring and alert thresholds selected.
- [ ] Provider failure status exposed to support/operations.
- [ ] Attribution included in user-facing UI where required.
- [ ] Owner and last review date recorded.

**Approval:** Integration is not production-ready until the checklist has an owner, evidence and sign-off.
