package com.fitnessfranchise.backend.nutrition;

import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
public class FoodCatalogController {
    private final FoodCatalog catalog;
    public FoodCatalogController(FoodCatalog catalog) { this.catalog=catalog; }
    @GetMapping("/api/foods") public List<FoodCatalog.Entry> list() { return catalog.list(); }
}
