# Category Management Specification

## Purpose

Defines CRUD operations and default seeding for bet categories. Each user has isolated categories with optional icon and color for UI personalization.

## Requirements

### Requirement: Default Category Seeding

The system SHALL create default categories (Fútbol, Básquet) automatically when a new user registers. Default categories MUST be assigned to the new user's user_id.

#### Scenario: Defaults created on registration

- GIVEN a new user registers successfully
- WHEN the user's account is created
- THEN two categories exist for that user: "Fútbol" and "Básquet"
- AND each has a default icon and color assigned

#### Scenario: Defaults not duplicated on re-registration

- GIVEN a user already has default categories
- WHEN the user somehow triggers category creation again
- THEN no duplicate default categories are created

### Requirement: Create Category

The system SHALL allow authenticated users to create custom categories with a name, optional icon (emoji or icon identifier), and optional color (hex code).

#### Scenario: Successful category creation

- WHEN POST /api/categories is called with { name: "Tenis", icon: "🎾", color: "#4CAF50" }
- THEN a 201 response is returned with id, name, icon, color, and created_at
- AND the category is scoped to the authenticated user

#### Scenario: Duplicate category name

- GIVEN a user already has a category named "Tenis"
- WHEN POST /api/categories is called with name "Tenis" by the same user
- THEN a 409 Conflict response is returned with error "Category name already exists"

#### Scenario: Missing category name

- WHEN POST /api/categories is called without a name or with an empty name
- THEN a 422 Validation Error response is returned

### Requirement: List Categories

The system SHALL return all categories for the authenticated user, ordered by name ascending.

#### Scenario: List user categories

- GIVEN a user has categories: Básquet, Fútbol, Tenis
- WHEN GET /api/categories is called
- THEN a 200 response returns the 3 categories in alphabetical order

#### Scenario: List with no categories

- GIVEN a user has no categories (edge case — should not occur with default seeding)
- WHEN GET /api/categories is called
- THEN a 200 response returns an empty array

### Requirement: Update Category

The system SHALL allow updating a category's name, icon, or color. The name uniqueness constraint applies per user.

#### Scenario: Successful update

- GIVEN a user has a category with id "cat-123"
- WHEN PUT /api/categories/cat-123 is called with { name: "Fútbol ⚽" }
- THEN a 200 response returns the updated category

#### Scenario: Update to duplicate name

- GIVEN a user has categories "Tenis" and "Padel"
- WHEN PUT /api/categories/{padel-id} is called with { name: "Tenis" }
- THEN a 409 Conflict response is returned

#### Scenario: Update non-existent category

- WHEN PUT /api/categories/nonexistent-id is called
- THEN a 404 Not Found response is returned

### Requirement: Delete Category

The system SHALL allow deleting a category that has no associated bets. If bets exist for the category, deletion MUST be rejected (RESTRICT).

#### Scenario: Successful deletion

- GIVEN a user has a category with no bets
- WHEN DELETE /api/categories/{id} is called
- THEN a 204 No Content response is returned
- AND the category is removed

#### Scenario: Deletion blocked by associated bets

- GIVEN a category has 5 associated bets
- WHEN DELETE /api/categories/{id} is called
- THEN a 409 Conflict response is returned with error "Cannot delete category with associated bets"

#### Scenario: Delete non-existent category

- WHEN DELETE /api/categories/nonexistent-id is called
- THEN a 404 Not Found response is returned

### Requirement: Category Data Isolation

The system MUST enforce that each user can only access, modify, or delete their own categories. Cross-user category access MUST be rejected.

#### Scenario: Cross-user isolation

- GIVEN user A has category "Fútbol" and user B has category "Básquet"
- WHEN user A requests categories
- THEN only user A's categories are returned
- AND user B's categories are invisible to user A
