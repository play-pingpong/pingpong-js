# Changelog

## [2.0.0] - Unreleased

### Changed
- Needs `@pingpong-js/fetch` 2
- `withZodRegistry` has no second argument any more. It knows the address of each answer
- `createTypedClient` throws a `RequestFailedError` for a failed request, instead of a validation error

### Fixed
- `withZodRegistry` mixed up the addresses of parallel requests
- Patterns with the flag `g` only matched every second time
- `withZodParse` ignored `statusCodes`, and said nothing with `strict: false`
