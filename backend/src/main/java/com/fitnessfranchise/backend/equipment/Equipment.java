package com.fitnessfranchise.backend.equipment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Enumerated;
import jakarta.persistence.EnumType;

@Entity
@Table(name = "equipments", schema = "public")
public class Equipment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    @Column(name = "type", nullable = false, length = 50)
    private String type;

    @Column(name = "category", nullable = false, length = 50)
    private String category;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private EquipmentStatus status;

    protected Equipment() {
    }

    public Equipment(Long id, String name, String type, String category) {
        this(id, name, type, category, EquipmentStatus.AVAILABLE);
    }

    public Equipment(Long id, String name, String type, String category, EquipmentStatus status) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.category = category;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getType() {
        return type;
    }

    public String getCategory() {
        return category;
    }

    public EquipmentStatus getStatus() {
        return status;
    }

    public void update(String name, String type, String category, EquipmentStatus status) {
        this.name = name;
        this.type = type;
        this.category = category;
        this.status = status;
    }
}
