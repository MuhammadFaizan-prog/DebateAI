package services

import (
	"context"
	"testing"

	"arguehub/internal/testkit"
	"arguehub/models"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

func TestUpdateUserPointsIncrementsProfileScore(t *testing.T) {
	users := testkit.ConnectMongo(t).Collection("users")
	ctx := context.Background()
	id := primitive.NewObjectID()
	if _, err := users.InsertOne(ctx, bson.M{"_id": id, "score": 100}); err != nil {
		t.Fatalf("insert user: %v", err)
	}

	if err := UpdateUserPoints(id, 50); err != nil {
		t.Fatalf("award coach points: %v", err)
	}

	var stored models.User
	if err := users.FindOne(ctx, bson.M{"_id": id}).Decode(&stored); err != nil {
		t.Fatalf("read updated user: %v", err)
	}
	if stored.Score != 150 {
		t.Errorf("profile score = %d, want 150", stored.Score)
	}
}
