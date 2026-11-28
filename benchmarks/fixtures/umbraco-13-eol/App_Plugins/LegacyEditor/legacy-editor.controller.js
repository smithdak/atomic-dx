angular.module("umbraco").controller("Atomic.LegacyHeroEditorController", function ($scope) {
  $scope.headline = $scope.model.value || "";
});
